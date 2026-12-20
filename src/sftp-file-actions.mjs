// SFTP file actions for the MCP App management channel (preview / mkdir /
// rename / remove), ported in spirit from whitejoce/dsh_ssh file actions.
//
// These helpers operate on an ssh2 SFTPWrapper-like object (callback API) so
// they can be unit-tested with an in-memory fake. They are only reachable
// through the app-only tools in src/server/index.mjs
// (_meta.ui.visibility = ["app"]); model-visible tools must not call them.
//
// Guardrails:
// - Entry names are validated after trimming: empty, ".", "..", and names
//   containing "/", "\\" or NUL are rejected (trimming first closes the
//   " .. " bypass where the raw name passed but the trimmed name traversed).
// - Preview is read-only, capped at 256 KiB, and rejects binary content
//   (NUL byte) instead of returning mojibake.
// - Rename refuses to overwrite an existing target (POSIX rename(2) via
//   SFTP would otherwise silently replace files).
// - Remove refuses the filesystem root and the remote home directory
//   itself, and decides unlink vs rmdir from a server-side lstat rather
//   than trusting a client-supplied kind (a symlink to a directory is
//   unlinked, never followed). Non-empty directories fail in rmdir.
//   Deletion confirmation lives in the UI dialog; there is no recursive
//   delete here by design.
import path from 'node:path';

export const MAX_PREVIEW_BYTES = 256 * 1024; // 256 KiB read-only preview cap

export function sftpCall(fn) {
  return new Promise((resolve, reject) => {
    fn((err, value) => (err ? reject(err) : resolve(value)));
  });
}

function isNotFound(err) {
  return err?.code === 2 || err?.code === 'ENOENT';
}

// Validate a single path entry name. Returns the trimmed name to use.
export function assertSafeEntryName(name, label = 'file or directory name') {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  if (!trimmed || trimmed === '.' || trimmed === '..' || /[/\\\0]/.test(trimmed)) {
    throw new Error(`Invalid ${label}.`);
  }
  return trimmed;
}

export async function resolveRemoteTarget(sftp, rawPath) {
  const trimmed = typeof rawPath === 'string' ? rawPath.trim() : '';
  if (!trimmed || trimmed === '.' || trimmed === '~') {
    return sftpCall(cb => sftp.realpath('.', cb));
  }
  if (trimmed.startsWith('~/')) {
    const home = await sftpCall(cb => sftp.realpath('.', cb));
    const joined = path.posix.resolve(home, trimmed.slice(2));
    return sftpCall(cb => sftp.realpath(joined, cb)).catch(() => joined);
  }
  return sftpCall(cb => sftp.realpath(trimmed, cb));
}

// Resolve a remote entry path without dereferencing the leaf itself, so
// lstat / rename / unlink act on symlinks (including dangling symlinks)
// rather than their targets on real OpenSSH SFTP servers.
async function resolveRemoteEntryPath(sftp, rawPath) {
  const trimmed = typeof rawPath === 'string' ? rawPath.trim() : '';
  if (!trimmed || trimmed === '.' || trimmed === '~') {
    return sftpCall(cb => sftp.realpath('.', cb));
  }
  let candidate;
  if (trimmed.startsWith('~/')) {
    const home = await sftpCall(cb => sftp.realpath('.', cb));
    candidate = path.posix.resolve(home, trimmed.slice(2));
  } else if (trimmed.startsWith('/')) {
    candidate = path.posix.resolve(trimmed);
  } else {
    const home = await sftpCall(cb => sftp.realpath('.', cb));
    candidate = path.posix.resolve(home, trimmed);
  }
  if (candidate === '/') return '/';
  const parent = path.posix.dirname(candidate);
  const base = path.posix.basename(candidate);
  const resolvedParent = await resolveRemoteTarget(sftp, parent);
  return path.posix.join(resolvedParent, base);
}

export function entryKind(attrs) {
  if (!attrs) return 'file';
  if (typeof attrs.isDirectory === 'function' ? attrs.isDirectory() : (attrs.mode & 0o170000) === 0o040000) return 'dir';
  if (typeof attrs.isSymbolicLink === 'function' ? attrs.isSymbolicLink() : (attrs.mode & 0o170000) === 0o120000) return 'link';
  return 'file';
}

async function lstatOrNull(sftp, target) {
  return sftpCall(cb => sftp.lstat(target, cb)).catch(err => {
    if (isNotFound(err)) return null;
    throw err;
  });
}

async function assertNotRootOrHome(sftp, absPath, verb) {
  if (absPath === '/') throw new Error(`Refusing to ${verb} root directory.`);
  const home = await sftpCall(cb => sftp.realpath('.', cb));
  if (absPath === home) throw new Error(`Refusing to ${verb} home directory.`);
}

// Read up to MAX_PREVIEW_BYTES of a remote text file. `signal` is an
// AbortSignal; `abortedMessage` is thrown/reported on abort.
export async function previewTextFile(sftp, remotePath, signal, abortedMessage = 'SSH operation cancelled.') {
  const absPath = await resolveRemoteTarget(sftp, remotePath);
  const stats = await sftpCall(cb => sftp.stat(absPath, cb));
  if (entryKind(stats) === 'dir') throw new Error('Cannot preview a directory.');
  const size = Number(stats?.size || 0);
  const chunks = [];
  let total = 0;
  let truncated = false;
  await new Promise((resolve, reject) => {
    const stream = sftp.createReadStream(absPath, { start: 0, end: MAX_PREVIEW_BYTES });
    const onAbort = () => { stream.destroy(new Error(abortedMessage)); };
    signal?.addEventListener('abort', onAbort, { once: true });
    stream.on('data', chunk => {
      if (total >= MAX_PREVIEW_BYTES) { truncated = true; return; }
      const remaining = MAX_PREVIEW_BYTES - total;
      if (chunk.length > remaining) {
        chunks.push(chunk.subarray(0, remaining));
        total += remaining;
        truncated = true;
        stream.destroy();
      } else {
        chunks.push(chunk);
        total += chunk.length;
      }
    });
    stream.on('error', err => {
      signal?.removeEventListener('abort', onAbort);
      if (truncated) resolve();
      else reject(err);
    });
    stream.on('end', () => { signal?.removeEventListener('abort', onAbort); resolve(); });
    stream.on('close', () => { signal?.removeEventListener('abort', onAbort); resolve(); });
  });
  const buf = Buffer.concat(chunks);
  if (buf.includes(0)) throw new Error('Binary file cannot be previewed as text.');
  return {
    path: absPath,
    name: path.posix.basename(absPath),
    size,
    truncated: truncated || size > MAX_PREVIEW_BYTES,
    text: buf.toString('utf8'),
  };
}

export async function mkdirEntry(sftp, remoteDir, name) {
  const safeName = assertSafeEntryName(name, 'directory name');
  const baseDir = await resolveRemoteTarget(sftp, remoteDir || '.');
  const targetPath = path.posix.join(baseDir, safeName);
  if (await lstatOrNull(sftp, targetPath)) {
    throw new Error(`"${safeName}" already exists.`);
  }
  await sftpCall(cb => sftp.mkdir(targetPath, cb));
  return { path: targetPath };
}

export async function renameEntry(sftp, remotePath, newName) {
  const safeName = assertSafeEntryName(newName);
  const absPath = await resolveRemoteEntryPath(sftp, remotePath).catch(err => {
    if (isNotFound(err)) throw new Error(`"${remotePath}" does not exist.`);
    throw err;
  });
  await assertNotRootOrHome(sftp, absPath, 'rename');
  if (!(await lstatOrNull(sftp, absPath))) {
    throw new Error(`"${absPath}" does not exist.`);
  }
  const targetPath = path.posix.join(path.posix.dirname(absPath), safeName);
  if (targetPath === absPath) return { path: targetPath };
  if (await lstatOrNull(sftp, targetPath)) {
    throw new Error(`"${safeName}" already exists. Rename refused to avoid overwriting it.`);
  }
  await sftpCall(cb => sftp.rename(absPath, targetPath, cb));
  return { path: targetPath };
}

// `kind` is accepted for call-site compatibility but ignored: the unlink /
// rmdir choice comes from lstat so a stale or forged client kind cannot
// turn a directory removal into an unlink or vice versa.
export async function removeEntry(sftp, remotePath, _kind) {
  const absPath = await resolveRemoteEntryPath(sftp, remotePath).catch(err => {
    if (isNotFound(err)) throw new Error(`"${remotePath}" does not exist.`);
    throw err;
  });
  await assertNotRootOrHome(sftp, absPath, 'remove');
  const stats = await lstatOrNull(sftp, absPath);
  if (!stats) throw new Error(`"${absPath}" does not exist.`);
  if (entryKind(stats) === 'dir') await sftpCall(cb => sftp.rmdir(absPath, cb));
  else await sftpCall(cb => sftp.unlink(absPath, cb));
  return { removed: absPath };
}
