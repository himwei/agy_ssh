import path from 'node:path'
import { createEngine } from '../engine.mjs'
import { login, vaultKey } from '../auth.mjs'
import { vault as defaultVault, dshVault as defaultDshVault } from '../vault.mjs'
import { previewConfig, readConfig, saveConfig } from '../config.mjs'
import {
  defaultConfigPath,
  getHostPolicy,
  readPolicy,
  resolveConfigFile,
  saveGlobalPolicy,
  saveHostPolicy,
  saveMetricsConfig,
} from '../policy.mjs'
import { formatCredentialHostKey } from '../core/transport.mjs'
import { discoverDshPolicyPath, migrateFromDsh } from '../migrate.mjs'

export function createSshManager({
  dataDir = '',
  configFile = '',
  makeEngine = createEngine,
  vault = defaultVault,
  dshVault = defaultDshVault,
} = {}) {
  const policyOpts = dataDir ? { dataDir } : {}
  const pool = new Map() // alias -> { alias, engine, revision, standbyTimer, connectedAt, authorizedForAgent }
  const logins = new Map() // alias -> active login transaction
  let activeAlias = ''

  const presence = new Map()
  const presenceTtl = 30000
  const trackedVault = {
    get available() { return vault.available },
    get backend() { return vault.backend },
    read: key => vault.read(key),
    async write(key, secret) {
      presence.delete(key)
      const res = await vault.write(key, secret)
      presence.set(key, { saved: true, at: Date.now() })
      return res
    },
    async remove(key) {
      presence.delete(key)
      const res = await vault.remove(key)
      presence.set(key, { saved: false, at: Date.now() })
      return res
    },
    async has(key) {
      if (!vault.available) return false
      const cached = presence.get(key)
      if (cached && Date.now() - cached.at < presenceTtl) return cached.saved
      try {
        const saved = Boolean(vault.has ? await vault.has(key) : await vault.read(key))
        presence.set(key, { saved, at: Date.now() })
        return saved
      } catch {
        return false
      }
    },
  }

  function getPolicy() {
    return readPolicy(configFile || defaultConfigPath, policyOpts)
  }

  function activeConfigFile() {
    if (configFile) return resolveConfigFile(configFile)
    try {
      const pol = getPolicy()
      return resolveConfigFile(pol.sshConfigPath)
    } catch {
      return defaultConfigPath
    }
  }

  function isEntryConnected(entry) {
    if (!entry?.engine) return false
    const st = entry.engine.status()
    return st?.hosts?.some(h => h.alias === entry.alias && h.status === 'connected')
  }

  function clearStandbyTimer(entry) {
    if (entry?.standbyTimer) {
      clearTimeout(entry.standbyTimer)
      entry.standbyTimer = undefined
    }
  }

  function refreshStandbyTimer(entry) {
    if (!entry) return
    clearStandbyTimer(entry)
    let idleMin = 15
    try { idleMin = getPolicy().standbyIdleMin } catch {}
    if (!idleMin || idleMin <= 0) return
    entry.standbyTimer = setTimeout(() => {
      if (pool.get(entry.alias) === entry) {
        pool.delete(entry.alias)
        if (activeAlias === entry.alias) activeAlias = ''
      }
      void Promise.resolve().then(() => entry.engine.dispose()).catch(() => {})
    }, idleMin * 60000)
    entry.standbyTimer.unref?.()
  }

  function touchEntry(entry) {
    if (entry) refreshStandbyTimer(entry)
  }

  function autoHostsWithMeta() {
    try {
      const cfg = readConfig(activeConfigFile())
      const pol = getPolicy()
      return cfg.hosts
        .map(h => ({ alias: h.alias, ...getHostPolicy(pol, h.alias) }))
        .filter(h => h.autoConnect)
    } catch {
      return []
    }
  }

  async function disconnect(alias) {
    const target = alias || activeAlias
    if (!target) return { disconnected: false, alias: '' }
    const tx = logins.get(target)
    if (tx) {
      tx.cancel()
      logins.delete(target)
    }
    const entry = pool.get(target)
    if (entry) {
      clearStandbyTimer(entry)
      pool.delete(target)
      await Promise.resolve().then(() => entry.engine.dispose()).catch(() => {})
    }
    if (activeAlias === target) activeAlias = ''
    return { disconnected: Boolean(entry), alias: target }
  }

  async function connectForAgent(alias, signal) {
    if (typeof alias !== 'string' || !alias.trim()) throw new Error('Invalid SSH host alias')
    const cfgPath = activeConfigFile()
    const cfg = readConfig(cfgPath)
    const pol = getPolicy()
    if (!cfg.hosts.some(h => h.alias === alias) || !getHostPolicy(pol, alias).autoConnect) {
      throw new Error(`SSH host "${alias}" is not enabled for autonomous agent connection (set autoConnect: true in SSH Hosts manager or migrate from dsh_ssh).`)
    }
    const existing = pool.get(alias)
    if (existing && existing.revision === cfg.revision && isEntryConnected(existing)) {
      existing.authorizedForAgent = true
      activeAlias = alias
      touchEntry(existing)
      return { status: 'ok', host: alias, reused: true, text: `Connected to ${alias} (reused active SSH connection).` }
    }
    if (existing) await disconnect(alias)

    const engine = makeEngine()
    let triedVault = false
    try {
      await engine.connect(alias, signal, {
        sshConfigPath: cfgPath,
        promptAuth: async req => {
          if (req.kind !== 'password' || req.alias !== alias || triedVault || !trackedVault.available || !req.fingerprint?.startsWith('SHA256:')) {
            return undefined
          }
          triedVault = true
          try {
            const raw = await trackedVault.read(vaultKey(alias))
            const saved = raw ? JSON.parse(raw) : null
            const target = formatCredentialHostKey(req)
            if (saved?.target === target && saved.fingerprint === req.fingerprint && typeof saved.value === 'string') {
              return saved.value
            }
          } catch {}
          return undefined
        },
      })
      signal?.throwIfAborted?.()
      const entry = {
        alias,
        engine,
        revision: cfg.revision,
        connectedAt: Date.now(),
        authorizedForAgent: true,
      }
      pool.set(alias, entry)
      activeAlias = alias
      refreshStandbyTimer(entry)
      return { status: 'ok', host: alias, reused: false, text: `Connected to ${alias}.` }
    } catch (err) {
      await Promise.resolve().then(() => engine.dispose()).catch(() => {})
      const hint = ['host_key_rejected', 'auth_failed'].includes(err?.code)
        ? ` Open the SSH Hosts manager to connect to "${alias}" once interactively and verify host key or save credentials.`
        : ''
      throw new Error(`${err?.message || 'SSH connection failed.'}${hint}`)
    }
  }

  function requireAuthorizedEntry(hostAlias) {
    const alias = hostAlias || activeAlias
    if (!alias) throw new Error('No SSH host is currently connected. Call ssh_connect first.')
    const entry = pool.get(alias)
    if (!entry || !isEntryConnected(entry)) {
      throw new Error(`SSH host "${alias}" is not connected. Call ssh_connect first.`)
    }
    const pol = getPolicy()
    if (!entry.authorizedForAgent && !getHostPolicy(pol, alias).autoConnect) {
      throw new Error(`SSH host "${alias}" is connected in management mode only and not authorized for agent tools.`)
    }
    touchEntry(entry)
    return entry
  }

  async function runAgentTool(name, args, signal) {
    if (name === 'ssh_connect') {
      return connectForAgent(args.host, signal)
    }
    if (name === 'ssh_status') {
      const target = args?.host || activeAlias
      const entry = target ? pool.get(target) : null
      const connected = Boolean(entry && isEntryConnected(entry))
      if (!connected) {
        if (args?.metrics) throw new Error('No SSH host is currently connected.')
        const autoHosts = autoHostsWithMeta()
        const dshInfo = discoverDshPolicyPath({ configFile: configFile || defaultConfigPath, targetPolicyOpts: policyOpts })
        const diag = {
          connected: false,
          host: '',
          activeHosts: [...pool.values()].filter(isEntryConnected).map(e => e.alias),
          autoConnectHosts: autoHosts.map(h => ({ alias: h.alias, note: h.note, defaultCwd: h.defaultCwd })),
          dshMigrationAvailable: dshInfo.found,
        }
        return { status: 'ok', text: JSON.stringify(diag, null, 2), data: diag }
      }
      touchEntry(entry)
      if (args?.metrics) {
        const custom = getPolicy().metrics.custom
        const metrics = await entry.engine.metrics(signal, custom)
        return { status: 'ok', text: JSON.stringify(metrics, null, 2), data: metrics }
      }
      const st = entry.engine.status()
      const data = {
        connected: true,
        host: entry.alias,
        authorizedForAgent: entry.authorizedForAgent || getHostPolicy(getPolicy(), entry.alias).autoConnect,
        activeHosts: [...pool.values()].filter(isEntryConnected).map(e => e.alias),
        status: st,
      }
      return { status: 'ok', text: JSON.stringify(data, null, 2), data }
    }

    if (name === 'ssh_output') {
      const entry = requireAuthorizedEntry(args?.host)
      const res = await entry.engine.run('ssh_output', args, signal, undefined, 'default')
      if (!['ok', 'nonzero'].includes(res.status)) throw new Error(res.text)
      return res
    }

    const entry = requireAuthorizedEntry(args?.host)
    if (name === 'ssh_upload' || name === 'ssh_download') {
      if (!args?.localPath || !path.isAbsolute(args.localPath)) {
        throw new Error('localPath must be an absolute local file or directory path.')
      }
    }
    let execArgs = { ...args, host: entry.alias }
    if (name === 'ssh_exec' && !execArgs.cwd) {
      const defaultCwd = getHostPolicy(getPolicy(), entry.alias).defaultCwd
      if (defaultCwd) execArgs.cwd = defaultCwd
    }
    const res = await entry.engine.run(name, execArgs, signal, undefined, 'default')
    if (!['ok', 'nonzero'].includes(res.status)) throw new Error(res.text)
    return res
  }

  // Interactive login for MCP App UI (challenge-response over app-only tools)
  async function startInteractiveLogin(alias, { authorizeAgent = false } = {}) {
    if (!alias) throw new Error('Missing SSH alias')
    const cfgPath = activeConfigFile()
    const cfg = readConfig(cfgPath)
    if (!cfg.hosts.some(h => h.alias === alias)) {
      throw new Error(`SSH host "${alias}" not found in ${cfgPath}`)
    }
    const prevTx = logins.get(alias)
    if (prevTx) {
      prevTx.cancel()
      logins.delete(alias)
    }
    const engine = makeEngine()
    const tx = login(engine, alias, trackedVault, 120000, { sshConfigPath: cfgPath })
    logins.set(alias, { tx, engine, revision: cfg.revision, authorizeAgent })
    try {
      const step = await tx.start()
      if (step?.challenge) {
        return { state: 'challenge', alias, challenge: step.challenge }
      }
      logins.delete(alias)
      const entry = {
        alias,
        engine,
        revision: cfg.revision,
        connectedAt: Date.now(),
        authorizedForAgent: Boolean(authorizeAgent || getHostPolicy(getPolicy(), alias).autoConnect),
      }
      const old = pool.get(alias)
      if (old) {
        clearStandbyTimer(old)
        void Promise.resolve().then(() => old.engine.dispose()).catch(() => {})
      }
      pool.set(alias, entry)
      if (entry.authorizedForAgent) activeAlias = alias
      refreshStandbyTimer(entry)
      return { state: 'connected', alias, warning: step?.warning || '' }
    } catch (err) {
      logins.delete(alias)
      await Promise.resolve().then(() => engine.dispose()).catch(() => {})
      throw err
    }
  }

  async function respondInteractiveLogin(alias, answerPayload) {
    const pending = logins.get(alias)
    if (!pending) throw new Error(`No pending interactive login for "${alias}"`)
    try {
      const step = await pending.tx.answer(answerPayload)
      if (step?.challenge) {
        return { state: 'challenge', alias, challenge: step.challenge }
      }
      logins.delete(alias)
      const entry = {
        alias,
        engine: pending.engine,
        revision: pending.revision,
        connectedAt: Date.now(),
        authorizedForAgent: Boolean(pending.authorizeAgent || getHostPolicy(getPolicy(), alias).autoConnect),
      }
      const old = pool.get(alias)
      if (old) {
        clearStandbyTimer(old)
        void Promise.resolve().then(() => old.engine.dispose()).catch(() => {})
      }
      pool.set(alias, entry)
      if (entry.authorizedForAgent) activeAlias = alias
      refreshStandbyTimer(entry)
      return { state: 'connected', alias, warning: step?.warning || '' }
    } catch (err) {
      logins.delete(alias)
      await Promise.resolve().then(() => pending.engine.dispose()).catch(() => {})
      throw err
    }
  }

  async function getSnapshot() {
    const cfgPath = activeConfigFile()
    const pol = getPolicy()
    let cfg = { hosts: [], file: cfgPath, revision: '' }
    let configError = ''
    try {
      cfg = readConfig(cfgPath)
    } catch (err) {
      configError = err?.message || 'Failed to read SSH config'
    }

    const hosts = await Promise.all(cfg.hosts.map(async h => {
      const hp = getHostPolicy(pol, h.alias)
      const entry = pool.get(h.alias)
      const connected = Boolean(entry && isEntryConnected(entry))
      const hasSavedPassword = await trackedVault.has(vaultKey(h.alias))
      return {
        alias: h.alias,
        hostName: h.fields?.HostName || h.alias,
        user: h.fields?.User || '',
        port: h.fields?.Port || '22',
        identityFile: h.fields?.IdentityFile || '',
        proxyJump: h.fields?.ProxyJump || '',
        editable: Boolean(h.editable),
        policy: hp,
        connected,
        isActive: activeAlias === h.alias && connected,
        hasSavedPassword,
      }
    }))

    const dshDiscovery = discoverDshPolicyPath({
      configFile: configFile || defaultConfigPath,
      targetPolicyOpts: policyOpts,
    })

    const customConfigPath = path.resolve(cfgPath) !== path.resolve(defaultConfigPath) ? path.resolve(cfgPath) : ''
    return {
      sshConfigPath: cfgPath,
      customConfigPath,
      sshConfigRevision: cfg.revision || '',
      sshConfigText: cfg.text || '',
      policyPath: pol.file,
      configError,
      activeAlias,
      vaultAvailable: trackedVault.available,
      vaultBackend: trackedVault.backend,
      globalPolicy: {
        connectionMode: pol.connectionMode,
        standbyIdleMin: pol.standbyIdleMin,
        sshConfigPath: pol.sshConfigPath,
      },
      customMetrics: pol.metrics.custom,
      hosts,
      dshMigration: {
        available: dshDiscovery.found,
        sourcePolicyPath: dshDiscovery.path,
      },
    }
  }

  async function getHostMetrics(alias, signal) {
    const entry = pool.get(alias)
    if (!entry || !isEntryConnected(entry)) throw new Error(`Host "${alias}" is not connected`)
    touchEntry(entry)
    const custom = getPolicy().metrics.custom
    return entry.engine.metrics(signal, custom)
  }

  function requireConnectedEntry(alias) {
    const entry = pool.get(alias)
    if (!entry || !isEntryConnected(entry)) throw new Error(`Host "${alias}" is not connected`)
    touchEntry(entry)
    return entry
  }

  async function listRemoteDir(alias, remotePath = '.', signal) {
    return requireConnectedEntry(alias).engine.listDir(remotePath, signal)
  }

  async function readRemoteTextFile(alias, remotePath, signal) {
    return requireConnectedEntry(alias).engine.readTextFile(remotePath, signal)
  }

  async function mkdirRemote(alias, remoteDir, name, signal) {
    return requireConnectedEntry(alias).engine.mkdir(remoteDir, name, signal)
  }

  async function renameRemotePath(alias, remotePath, newName, signal) {
    return requireConnectedEntry(alias).engine.renamePath(remotePath, newName, signal)
  }

  async function removeRemotePath(alias, remotePath, kind, signal) {
    return requireConnectedEntry(alias).engine.removePath(remotePath, kind, signal)
  }

  async function downloadRemoteBytes(alias, remotePath, signal) {
    return requireConnectedEntry(alias).engine.downloadBytes(remotePath, signal)
  }

  async function uploadRemoteBytes(alias, remoteDir, fileName, base64, overwrite = false, signal) {
    return requireConnectedEntry(alias).engine.uploadBytes(remoteDir, fileName, base64, overwrite, signal)
  }

  async function runMigration(options = {}) {
    presence.clear()
    return migrateFromDsh({
      ...options,
      configFile: configFile || defaultConfigPath,
      targetPolicyOpts: policyOpts,
      dshVault,
      agyVault: vault,
    })
  }

  function updateHostPolicy(payload) {
    return saveHostPolicy(payload, configFile || defaultConfigPath, policyOpts)
  }

  function updateGlobalPolicy(payload) {
    const next = saveGlobalPolicy(payload, configFile || defaultConfigPath, policyOpts)
    for (const entry of pool.values()) refreshStandbyTimer(entry)
    return next
  }

  function updateCustomMetrics(custom) {
    return saveMetricsConfig({ custom }, configFile || defaultConfigPath, policyOpts)
  }

  function saveHostConfig({ alias = '', fields = {} } = {}) {
    const cfgPath = activeConfigFile()
    const cfg = readConfig(cfgPath)
    const { text } = previewConfig({ revision: cfg.revision, alias, fields }, cfgPath)
    return saveConfig({ revision: cfg.revision, text }, cfgPath)
  }

  async function dispose() {
    for (const pending of logins.values()) {
      pending.tx.cancel()
      await Promise.resolve().then(() => pending.engine.dispose()).catch(() => {})
    }
    logins.clear()
    for (const entry of pool.values()) {
      clearStandbyTimer(entry)
      await Promise.resolve().then(() => entry.engine.dispose()).catch(() => {})
    }
    pool.clear()
    activeAlias = ''
  }

  return {
    runAgentTool,
    startInteractiveLogin,
    respondInteractiveLogin,
    disconnect,
    getSnapshot,
    getHostMetrics,
    listRemoteDir,
    readRemoteTextFile,
    mkdirRemote,
    renameRemotePath,
    removeRemotePath,
    downloadRemoteBytes,
    uploadRemoteBytes,
    runMigration,
    updateHostPolicy,
    updateGlobalPolicy,
    updateCustomMetrics,
    saveHostConfig,
    dispose,
  }
}
