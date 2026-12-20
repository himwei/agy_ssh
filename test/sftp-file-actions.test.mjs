import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import path from 'node:path'
import test from 'node:test'
import {
  MAX_PREVIEW_BYTES,
  assertSafeEntryName,
  mkdirEntry,
  previewTextFile,
  removeEntry,
  renameEntry,
} from '../src/sftp-file-actions.mjs'

// Minimal in-memory ssh2 SFTPWrapper fake. Entries: Map<absPath, {kind, data?}>
// kind: 'dir' | 'file' | 'link'. Home is /home/dev.
function makeFakeSftp(seed = {}) {
  const entries = new Map([
    ['/', { kind: 'dir' }],
    ['/home', { kind: 'dir' }],
    ['/home/dev', { kind: 'dir' }],
  ])
  for (const [p, v] of Object.entries(seed)) entries.set(p, v)

  const notFound = () => Object.assign(new Error('No such file'), { code: 2 })
  const attrsFor = entry => ({
    size: entry.data ? entry.data.length : 0,
    mode: entry.kind === 'dir' ? 0o040755 : entry.kind === 'link' ? 0o120777 : 0o100644,
    isDirectory: () => entry.kind === 'dir',
    isSymbolicLink: () => entry.kind === 'link',
  })
  const resolve = p => (p === '.' || p === '~' ? '/home/dev' : path.posix.normalize(p))

  return {
    entries,
    realpath(p, cb) {
      const abs = resolve(p)
      const entry = entries.get(abs)
      if (!entry) return cb(notFound())
      if (entry.kind === 'link' && entry.target) {
        const target = resolve(entry.target)
        if (!entries.has(target)) return cb(notFound())
        return cb(null, target)
      }
      cb(null, abs)
    },
    stat(p, cb) {
      const entry = entries.get(resolve(p))
      if (!entry) return cb(notFound())
      cb(null, attrsFor(entry))
    },
    lstat(p, cb) {
      const entry = entries.get(resolve(p))
      if (!entry) return cb(notFound())
      cb(null, attrsFor(entry))
    },
    mkdir(p, cb) {
      const abs = resolve(p)
      if (entries.has(abs)) return cb(Object.assign(new Error('File exists'), { code: 4 }))
      entries.set(abs, { kind: 'dir' })
      cb(null)
    },
    rename(from, to, cb) {
      const src = resolve(from)
      const dst = resolve(to)
      if (!entries.has(src)) return cb(notFound())
      // POSIX rename silently replaces an existing file target; the
      // guardrail under test must prevent ever reaching this.
      entries.set(dst, entries.get(src))
      entries.delete(src)
      cb(null)
    },
    unlink(p, cb) {
      const abs = resolve(p)
      const entry = entries.get(abs)
      if (!entry) return cb(notFound())
      if (entry.kind === 'dir') return cb(Object.assign(new Error('Is a directory'), { code: 4 }))
      entries.delete(abs)
      cb(null)
    },
    rmdir(p, cb) {
      const abs = resolve(p)
      const entry = entries.get(abs)
      if (!entry) return cb(notFound())
      if (entry.kind !== 'dir') return cb(Object.assign(new Error('Not a directory'), { code: 4 }))
      const prefix = abs === '/' ? '/' : abs + '/'
      for (const key of entries.keys()) {
        if (key !== abs && key.startsWith(prefix)) {
          return cb(Object.assign(new Error('Directory not empty'), { code: 4 }))
        }
      }
      entries.delete(abs)
      cb(null)
    },
    createReadStream(p, opts = {}) {
      const entry = entries.get(resolve(p))
      if (!entry?.data) return Readable.from([])
      const start = opts.start ?? 0
      const end = opts.end === undefined ? entry.data.length - 1 : opts.end
      return Readable.from([entry.data.subarray(start, end + 1)])
    },
  }
}

test('name validation rejects empty, dot, dotdot, separators (incl. trim bypass)', () => {
  for (const bad of ['', '   ', '.', '..', ' .. ', ' . ', 'a/b', 'a\\b', '/etc', 'a\0b', null, undefined, 42]) {
    assert.throws(() => assertSafeEntryName(bad), /Invalid/, JSON.stringify(bad))
  }
  assert.equal(assertSafeEntryName(' notes.txt '), 'notes.txt')
  assert.equal(assertSafeEntryName('...'), '...')
  assert.equal(assertSafeEntryName('.hidden'), '.hidden')
})

test('mkdir/rename/remove reject unsafe names before touching SFTP', async () => {
  const sftp = makeFakeSftp({ '/home/dev/a.txt': { kind: 'file', data: Buffer.from('hi') } })
  await assert.rejects(mkdirEntry(sftp, '.', '../evil'), /Invalid directory name/)
  await assert.rejects(mkdirEntry(sftp, '.', ' .. '), /Invalid directory name/)
  await assert.rejects(renameEntry(sftp, '/home/dev/a.txt', 'sub/b.txt'), /Invalid/)
  await assert.rejects(renameEntry(sftp, '/home/dev/a.txt', ''), /Invalid/)
  assert.ok(sftp.entries.has('/home/dev/a.txt'))
})

test('remove refuses root and home itself', async () => {
  const sftp = makeFakeSftp()
  await assert.rejects(removeEntry(sftp, '/', 'dir'), /Refusing to remove root/)
  await assert.rejects(removeEntry(sftp, '/home/dev', 'dir'), /Refusing to remove home/)
  await assert.rejects(removeEntry(sftp, '.', 'dir'), /Refusing to remove home/)
  await assert.rejects(removeEntry(sftp, '~', 'dir'), /Refusing to remove home/)
  assert.ok(sftp.entries.has('/'))
  assert.ok(sftp.entries.has('/home/dev'))
})

test('rename refuses root/home and refuses to overwrite an existing target', async () => {
  const sftp = makeFakeSftp({
    '/home/dev/a.txt': { kind: 'file', data: Buffer.from('a') },
    '/home/dev/b.txt': { kind: 'file', data: Buffer.from('b') },
  })
  await assert.rejects(renameEntry(sftp, '/', 'root2'), /Refusing to rename root/)
  await assert.rejects(renameEntry(sftp, '~', 'home2'), /Refusing to rename home/)
  await assert.rejects(renameEntry(sftp, '/home/dev/a.txt', 'b.txt'), /already exists/)
  // Neither file was clobbered.
  assert.equal(sftp.entries.get('/home/dev/a.txt').data.toString(), 'a')
  assert.equal(sftp.entries.get('/home/dev/b.txt').data.toString(), 'b')
})

test('preview truncates at 256 KiB and flags truncation', async () => {
  const big = Buffer.alloc(MAX_PREVIEW_BYTES + 5000, 'x')
  const sftp = makeFakeSftp({ '/home/dev/big.log': { kind: 'file', data: big } })
  const res = await previewTextFile(sftp, '/home/dev/big.log')
  assert.equal(res.truncated, true)
  assert.equal(res.size, big.length)
  assert.equal(Buffer.byteLength(res.text), MAX_PREVIEW_BYTES)
})

test('preview rejects binary content and directories', async () => {
  const sftp = makeFakeSftp({
    '/home/dev/blob.bin': { kind: 'file', data: Buffer.from([0x7f, 0x45, 0x4c, 0x46, 0x00, 0x01]) },
    '/home/dev/sub': { kind: 'dir' },
  })
  await assert.rejects(previewTextFile(sftp, '/home/dev/blob.bin'), /Binary file/)
  await assert.rejects(previewTextFile(sftp, '/home/dev/sub'), /Cannot preview a directory/)
})

test('normal round-trip: mkdir, preview, rename, remove', async () => {
  const sftp = makeFakeSftp({
    '/home/dev/readme.txt': { kind: 'file', data: Buffer.from('hello sftp\n') },
  })
  const made = await mkdirEntry(sftp, '.', 'docs')
  assert.equal(made.path, '/home/dev/docs')
  await assert.rejects(mkdirEntry(sftp, '.', 'docs'), /already exists/)

  const preview = await previewTextFile(sftp, '~/readme.txt')
  assert.equal(preview.text, 'hello sftp\n')
  assert.equal(preview.truncated, false)

  const renamed = await renameEntry(sftp, '/home/dev/readme.txt', 'README.txt')
  assert.equal(renamed.path, '/home/dev/README.txt')
  assert.ok(!sftp.entries.has('/home/dev/readme.txt'))

  const removedFile = await removeEntry(sftp, '/home/dev/README.txt', 'file')
  assert.equal(removedFile.removed, '/home/dev/README.txt')
  const removedDir = await removeEntry(sftp, '/home/dev/docs', 'dir')
  assert.equal(removedDir.removed, '/home/dev/docs')
  assert.ok(!sftp.entries.has('/home/dev/docs'))
})

test('remove uses lstat, not client kind: non-empty dir fails, symlink unlinks', async () => {
  const sftp = makeFakeSftp({
    '/home/dev/sub': { kind: 'dir' },
    '/home/dev/sub/inner.txt': { kind: 'file', data: Buffer.from('x') },
    '/home/dev/link-to-sub': { kind: 'link', target: '/home/dev/sub' },
    '/home/dev/dangling-link': { kind: 'link', target: '/home/dev/missing' },
  })
  // Client claims 'file' for a non-empty dir: must still rmdir and fail.
  await assert.rejects(removeEntry(sftp, '/home/dev/sub', 'file'), /not empty/i)
  assert.ok(sftp.entries.has('/home/dev/sub'))
  // Client claims 'dir' for a symlink to a dir: realpath follows to target,
  // so removeEntry must resolve parent only and unlink the link itself.
  const res = await removeEntry(sftp, '/home/dev/link-to-sub', 'dir')
  assert.equal(res.removed, '/home/dev/link-to-sub')
  assert.ok(!sftp.entries.has('/home/dev/link-to-sub'))
  assert.ok(sftp.entries.has('/home/dev/sub'))
  // Dangling symlinks can also be renamed and unlinked without ENOENT from realpath.
  const renamedLink = await renameEntry(sftp, '/home/dev/dangling-link', 'broken-link')
  assert.equal(renamedLink.path, '/home/dev/broken-link')
  const removedLink = await removeEntry(sftp, '/home/dev/broken-link', 'link')
  assert.equal(removedLink.removed, '/home/dev/broken-link')
  assert.ok(!sftp.entries.has('/home/dev/broken-link'))
  await assert.rejects(removeEntry(sftp, '/home/dev/nope.txt', 'file'), /does not exist/)
})
