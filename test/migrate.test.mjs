import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { migrateFromDsh } from '../src/migrate.mjs'
import { readPolicy } from '../src/policy.mjs'
import { vaultKey } from '../src/auth.mjs'

function makeMemoryVault(initial = {}) {
  const store = new Map(Object.entries(initial))
  const reads = []
  return {
    available: true,
    backend: 'memory',
    store,
    reads,
    async has(key) { return store.has(key) },
    async read(key) { reads.push(key); return store.get(key) },
    async write(key, val) { store.set(key, val) },
    async remove(key) { return store.delete(key) },
  }
}

test('migrateFromDsh dryRun previews policy and vault without writing or reading secrets', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ssh-mig-'))
  try {
    const sshConfig = path.join(tmp, 'config')
    const dshPolicyFile = path.join(tmp, 'dsh-ssh.json')
    const dataDir = path.join(tmp, 'agy-data')
    fs.writeFileSync(sshConfig, 'Host prod-1\n  HostName 10.0.0.1\n  User root\n', 'utf8')
    fs.writeFileSync(dshPolicyFile, JSON.stringify({
      connectionMode: 'isolated',
      standbyIdleMin: 30,
      hosts: {
        'prod-1': { autoConnect: true, note: 'Production web', defaultCwd: '/srv/app' },
      },
      metrics: {
        custom: [{ key: 'gpu', label: 'GPU', command: 'nvidia-smi --query-gpu=utilization.gpu --format=csv,noheader' }],
      },
      sessionBindings: { 'old-dsh-session': { alias: 'prod-1', updatedAt: 12345 } },
    }), 'utf8')

    const dshVault = makeMemoryVault({ [vaultKey('prod-1')]: '{"target":"root@10.0.0.1:22","value":"secret"}' })
    const agyVault = makeMemoryVault()

    const report = await migrateFromDsh({
      sourcePolicyPath: dshPolicyFile,
      configFile: sshConfig,
      targetPolicyOpts: { dataDir },
      dryRun: true,
      dshVault,
      agyVault,
    })

    assert.equal(report.ok, true)
    assert.equal(report.dryRun, true)
    assert.equal(report.dshPolicyFound, true)
    assert.deepEqual(report.policy.hostsAdded, ['prod-1'])
    assert.deepEqual(report.policy.metricsAdded, ['gpu'])
    assert.deepEqual(report.vault.eligible, ['prod-1'])
    assert.deepEqual(report.vault.copied, [])
    // Dry run must NEVER call read() on dshVault
    assert.equal(dshVault.reads.length, 0)
    assert.equal(agyVault.store.size, 0)
    assert.equal(fs.existsSync(path.join(dataDir, 'agy-ssh.json')), false)
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})

test('migrateFromDsh applies policy, backs up existing policy, copies vault, and respects merge vs overwrite', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ssh-mig-apply-'))
  try {
    const sshConfig = path.join(tmp, 'config')
    const dshPolicyFile = path.join(tmp, 'dsh-ssh.json')
    const dataDir = path.join(tmp, 'agy-data')
    fs.mkdirSync(dataDir, { recursive: true })
    fs.writeFileSync(sshConfig, 'Host web\n  HostName 10.0.0.2\nHost db\n  HostName 10.0.0.3\n', 'utf8')

    // Pre-existing AGY policy for "web"
    fs.writeFileSync(path.join(dataDir, 'agy-ssh.json'), JSON.stringify({
      connectionMode: 'shared',
      standbyIdleMin: 15,
      hosts: {
        web: { autoConnect: false, note: 'Existing AGY note' },
      },
      metrics: { custom: [] },
    }), 'utf8')

    fs.writeFileSync(dshPolicyFile, JSON.stringify({
      connectionMode: 'isolated',
      standbyIdleMin: 45,
      hosts: {
        web: { autoConnect: true, note: 'DSH note', defaultCwd: '/var/www' },
        db: { autoConnect: true, note: 'Primary DB', defaultCwd: '/var/lib/pg' },
      },
      metrics: {
        custom: [{ key: 'pg', label: 'PG', command: 'pg_isready' }],
      },
    }), 'utf8')

    const dshVault = makeMemoryVault({
      [vaultKey('web')]: '{"value":"dsh-web-pw"}',
      [vaultKey('db')]: '{"value":"dsh-db-pw"}',
    })
    const agyVault = makeMemoryVault({
      [vaultKey('web')]: '{"value":"existing-agy-web-pw"}',
    })

    // 1) Merge mode
    const mergeReport = await migrateFromDsh({
      sourcePolicyPath: dshPolicyFile,
      configFile: sshConfig,
      targetPolicyOpts: { dataDir },
      strategy: 'merge',
      dryRun: false,
      dshVault,
      agyVault,
    })

    assert.equal(mergeReport.ok, true)
    assert.ok(mergeReport.backupPath && fs.existsSync(mergeReport.backupPath))
    assert.deepEqual(mergeReport.policy.hostsAdded, ['db'])
    assert.deepEqual(mergeReport.policy.hostsUpdated, ['web'])
    assert.deepEqual(mergeReport.vault.copied, ['db'])
    assert.deepEqual(mergeReport.vault.skippedExisting, ['web'])
    assert.equal(agyVault.store.get(vaultKey('web')), '{"value":"existing-agy-web-pw"}')
    assert.equal(agyVault.store.get(vaultKey('db')), '{"value":"dsh-db-pw"}')

    const afterMerge = readPolicy(sshConfig, { dataDir })
    assert.equal(afterMerge.connectionMode, 'shared')
    assert.equal(afterMerge.hosts.web.note, 'Existing AGY note')
    assert.equal(afterMerge.hosts.web.defaultCwd, '/var/www')
    assert.equal(afterMerge.hosts.db.autoConnect, true)
    assert.equal(afterMerge.metrics.custom.length, 1)

    // 2) Overwrite mode
    const overwriteReport = await migrateFromDsh({
      sourcePolicyPath: dshPolicyFile,
      configFile: sshConfig,
      targetPolicyOpts: { dataDir },
      strategy: 'overwrite',
      dryRun: false,
      dshVault,
      agyVault,
    })

    assert.equal(overwriteReport.ok, true)
    assert.deepEqual(overwriteReport.vault.copied.sort(), ['db', 'web'])
    assert.equal(agyVault.store.get(vaultKey('web')), '{"value":"dsh-web-pw"}')
    const afterOverwrite = readPolicy(sshConfig, { dataDir })
    assert.equal(afterOverwrite.connectionMode, 'isolated')
    assert.equal(afterOverwrite.standbyIdleMin, 45)
    assert.equal(afterOverwrite.hosts.web.note, 'DSH note')
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})
