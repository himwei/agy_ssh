import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { readConfig } from './config.mjs'
import {
  defaultConfigPath,
  DSH_POLICY_FILENAME,
  policyPathFor,
  readPolicy,
  resolveConfigFile,
  saveFullPolicy,
} from './policy.mjs'
import { vaultKey } from './auth.mjs'
import { dshVault as defaultDshVault, vault as defaultAgyVault } from './vault.mjs'

const MAX_CUSTOM_METRICS = 8

function expandHome(raw) {
  if (typeof raw !== 'string') return ''
  const s = raw.trim()
  if (!s) return ''
  if (s === '~') return os.homedir()
  if (s.startsWith('~/') || s.startsWith('~\\')) return path.join(os.homedir(), s.slice(2))
  return s
}

function isRegularFile(filePath) {
  try {
    const stat = fs.lstatSync(filePath, { throwIfNoEntry: false })
    return Boolean(stat && stat.isFile() && stat.nlink === 1)
  } catch {
    return false
  }
}

export function discoverDshPolicyPath({ sourcePolicyPath, configFile = defaultConfigPath, targetPolicyOpts = {} } = {}) {
  const candidates = []
  if (sourcePolicyPath) {
    const expanded = expandHome(sourcePolicyPath)
    if (!expanded) throw new Error('Invalid sourcePolicyPath')
    const resolved = path.resolve(expanded)
    candidates.push(resolved)
    if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
      candidates.unshift(path.join(resolved, DSH_POLICY_FILENAME))
    }
  } else {
    candidates.push(policyPathFor(configFile, { filename: DSH_POLICY_FILENAME }))
    try {
      const currentTarget = readPolicy(configFile, targetPolicyOpts)
      if (currentTarget.sshConfigPath) {
        candidates.push(policyPathFor(currentTarget.sshConfigPath, { filename: DSH_POLICY_FILENAME }))
      }
    } catch {}
  }
  const unique = [...new Set(candidates)]
  for (const candidate of unique) {
    if (isRegularFile(candidate)) {
      return { found: true, path: candidate, searched: unique }
    }
  }
  return { found: false, path: unique[0] || policyPathFor(configFile, { filename: DSH_POLICY_FILENAME }), searched: unique }
}

function collectCandidateAliases({ sourcePolicy, targetPolicy, sshConfigFile }) {
  const aliases = new Set([
    ...Object.keys(sourcePolicy?.hosts || {}),
    ...Object.keys(targetPolicy?.hosts || {}),
  ])
  try {
    const cfg = readConfig(sshConfigFile)
    for (const h of cfg.hosts || []) {
      if (h?.alias) aliases.add(h.alias)
    }
  } catch {}
  return [...aliases].sort()
}

function mergePolicies(sourcePolicy, targetPolicy, strategy) {
  const overwrite = strategy === 'overwrite'
  const targetExists = isRegularFile(targetPolicy.file)

  const nextGlobals = {
    connectionMode: overwrite || !targetExists ? sourcePolicy.connectionMode : targetPolicy.connectionMode,
    standbyIdleMin: overwrite || !targetExists ? sourcePolicy.standbyIdleMin : targetPolicy.standbyIdleMin,
    sshConfigPath: overwrite || !targetPolicy.sshConfigPath
      ? (sourcePolicy.sshConfigPath || targetPolicy.sshConfigPath)
      : targetPolicy.sshConfigPath,
  }

  const globalsChanged = []
  if (nextGlobals.connectionMode !== targetPolicy.connectionMode) globalsChanged.push('connectionMode')
  if (nextGlobals.standbyIdleMin !== targetPolicy.standbyIdleMin) globalsChanged.push('standbyIdleMin')
  if (nextGlobals.sshConfigPath !== targetPolicy.sshConfigPath) globalsChanged.push('sshConfigPath')

  const nextHosts = { ...targetPolicy.hosts }
  const hostsAdded = []
  const hostsUpdated = []
  const hostsSkipped = []

  for (const [alias, srcHost] of Object.entries(sourcePolicy.hosts || {})) {
    const prev = targetPolicy.hosts?.[alias]
    if (!prev) {
      nextHosts[alias] = { ...srcHost }
      hostsAdded.push(alias)
      continue
    }
    const merged = overwrite
      ? { ...prev, ...srcHost }
      : {
          ...srcHost,
          ...prev,
          ...(prev.note ? { note: prev.note } : (srcHost.note ? { note: srcHost.note } : {})),
          ...(prev.defaultCwd ? { defaultCwd: prev.defaultCwd } : (srcHost.defaultCwd ? { defaultCwd: srcHost.defaultCwd } : {})),
        }
    if (JSON.stringify(merged) !== JSON.stringify(prev)) {
      nextHosts[alias] = merged
      hostsUpdated.push(alias)
    } else {
      hostsSkipped.push(alias)
    }
  }

  const targetMetrics = Array.isArray(targetPolicy.metrics?.custom) ? targetPolicy.metrics.custom : []
  const sourceMetrics = Array.isArray(sourcePolicy.metrics?.custom) ? sourcePolicy.metrics.custom : []
  const metricMap = new Map(targetMetrics.map(m => [m.key, m]))
  const metricsAdded = []
  const metricsUpdated = []
  const metricsDropped = []

  for (const metric of sourceMetrics) {
    const existing = metricMap.get(metric.key)
    if (!existing) {
      if (metricMap.size >= MAX_CUSTOM_METRICS) {
        metricsDropped.push(metric.key)
        continue
      }
      metricMap.set(metric.key, metric)
      metricsAdded.push(metric.key)
    } else if (overwrite && JSON.stringify(existing) !== JSON.stringify(metric)) {
      metricMap.set(metric.key, metric)
      metricsUpdated.push(metric.key)
    }
  }

  return {
    nextPolicy: {
      ...nextGlobals,
      hosts: nextHosts,
      metrics: { custom: [...metricMap.values()] },
      sessionBindings: targetPolicy.sessionBindings || {},
    },
    diff: {
      globalsChanged,
      hostsAdded,
      hostsUpdated,
      hostsSkipped,
      metricsAdded,
      metricsUpdated,
      metricsDropped,
    },
  }
}

function backupTargetPolicy(targetFile) {
  if (!isRegularFile(targetFile)) return ''
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const backupPath = `${targetFile}.bak.${stamp}`
  fs.copyFileSync(targetFile, backupPath)
  return backupPath
}

export async function migrateFromDsh({
  sourcePolicyPath,
  configFile = defaultConfigPath,
  targetPolicyOpts = {},
  strategy = 'merge',
  migrateVault = true,
  dryRun = false,
  dshVault = defaultDshVault,
  agyVault = defaultAgyVault,
} = {}) {
  if (!['merge', 'overwrite'].includes(strategy)) {
    throw new Error('strategy must be "merge" or "overwrite"')
  }

  const discovery = discoverDshPolicyPath({ sourcePolicyPath, configFile, targetPolicyOpts })
  const targetPolicy = readPolicy(configFile, targetPolicyOpts)
  const sourcePolicy = discovery.found
    ? readPolicy(configFile, { policyFile: discovery.path })
    : null

  const resolvedSshConfig = sourcePolicy?.sshConfigPath
    ? resolveConfigFile(sourcePolicy.sshConfigPath)
    : (targetPolicy.sshConfigPath ? resolveConfigFile(targetPolicy.sshConfigPath) : resolveConfigFile(configFile))

  const warnings = []
  if (!discovery.found) {
    warnings.push(`No DSH policy file found (searched: ${discovery.searched.join(', ')}).`)
  }

  const merged = sourcePolicy
    ? mergePolicies(sourcePolicy, targetPolicy, strategy)
    : {
        nextPolicy: targetPolicy,
        diff: {
          globalsChanged: [],
          hostsAdded: [],
          hostsUpdated: [],
          hostsSkipped: [],
          metricsAdded: [],
          metricsUpdated: [],
          metricsDropped: [],
        },
      }

  if (merged.diff.metricsDropped.length > 0) {
    warnings.push(`Skipped ${merged.diff.metricsDropped.length} custom metric(s) due to 8-metric limit: ${merged.diff.metricsDropped.join(', ')}`)
  }

  const aliases = collectCandidateAliases({
    sourcePolicy,
    targetPolicy,
    sshConfigFile: resolvedSshConfig,
  })

  const vaultReport = {
    available: Boolean(dshVault?.available && agyVault?.available),
    eligible: [],
    copied: [],
    skippedExisting: [],
    failed: [],
  }

  if (migrateVault && vaultReport.available) {
    for (const alias of aliases) {
      const key = vaultKey(alias)
      try {
        const hasDsh = await dshVault.has(key)
        if (!hasDsh) continue
        const hasAgy = await agyVault.has(key)
        if (hasAgy && strategy !== 'overwrite') {
          vaultReport.skippedExisting.push(alias)
          continue
        }
        vaultReport.eligible.push(alias)
        if (!dryRun) {
          const secret = await dshVault.read(key)
          if (typeof secret === 'string' && secret.length > 0) {
            await agyVault.write(key, secret)
            vaultReport.copied.push(alias)
          }
        }
      } catch (err) {
        vaultReport.failed.push({ alias, error: err?.message || 'Vault migration failed' })
      }
    }
  } else if (migrateVault && !vaultReport.available) {
    warnings.push('System credential vault is unavailable on this environment; skipped password migration.')
  }

  let backupPath = ''
  const policyChanged = Boolean(
    sourcePolicy && (
      merged.diff.globalsChanged.length > 0
      || merged.diff.hostsAdded.length > 0
      || merged.diff.hostsUpdated.length > 0
      || merged.diff.metricsAdded.length > 0
      || merged.diff.metricsUpdated.length > 0
      || !isRegularFile(targetPolicy.file)
    )
  )

  if (!dryRun && policyChanged) {
    backupPath = backupTargetPolicy(targetPolicy.file)
    saveFullPolicy(merged.nextPolicy, configFile, targetPolicyOpts)
  }

  return {
    ok: true,
    dryRun,
    strategy,
    dshPolicyFound: discovery.found,
    sourcePolicyPath: discovery.path,
    targetPolicyPath: targetPolicy.file,
    sshConfigPath: resolvedSshConfig,
    backupPath,
    policyChanged,
    policy: merged.diff,
    vault: vaultReport,
    warnings,
  }
}
