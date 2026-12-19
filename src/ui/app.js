import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps'
import { createTranslator, detectLocale, LOCALES } from './i18n/index.js'

const app = new App({ name: 'AGY SSH', version: '0.1.0' }, {})

const ICONS = {
  logo: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m7 9 3 3-3 3"/><path d="M13 15h4"/></svg>`,
  refresh: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>`,
  plus: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>`,
  search: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  key: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>`,
  folder: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>`,
  file: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>`,
  edit: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>`,
  spark: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3m0 12v3M3 12h3m12 0h3m-3.6-6.4-2.1 2.1m-6.6 6.6-2.1 2.1m0-10.8 2.1 2.1m6.6 6.6 2.1 2.1"/></svg>`,
  copy: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  folderPlus: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10v6M9 13h6"/><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>`,
  upload: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
  download: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  eye: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
  trash: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
  terminal: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
  close: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
}

const state = {
  mode: 'full', // full (manager/global/aux_pane) | mini (inline ssh_status card in chat)
  miniData: null, // { host, isMetrics, status }
  locale: 'zh',
  theme: 'light',
  nav: 'hosts', // hosts | config | migrate
  hostSubTab: 'general', // general | metrics | sftp | raw
  snapshot: null,
  search: '',
  selectedAlias: '',
  metricsByAlias: {},
  metricsAuto: false,
  metricsTimer: null,
  sftpPath: '.',
  sftpParent: '',
  sftpEntries: [],
  sftpPreview: null, // { path, name, size, truncated, text }
  sftpDialog: null, // { kind: 'mkdir' | 'rename' | 'delete', targetPath, targetName, targetKind }
  migrationReport: null,
  migrationSourcePath: '',
  migrationStrategy: 'merge',
  migrateVault: true,
  challenge: null,
  hostModal: null, // { mode: 'new' | 'edit', alias, fields }
  busy: false,
  toast: '',
  error: '',
  capabilities: {},
}

let t = createTranslator(state.locale)
function setLocale(loc) {
  if (!LOCALES[loc]) return
  state.locale = loc
  t = createTranslator(loc)
  document.documentElement.lang = loc === 'zh' ? 'zh-CN' : 'en'
  render()
}

function setTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light'
  document.documentElement.dataset.theme = state.theme
  applyDocumentTheme(state.theme)
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function formatBytes(bytes) {
  const n = Number(bytes)
  if (!Number.isFinite(n) || n < 0) return '-'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MiB`
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GiB`
}

function barTone(pct) {
  if (pct >= 85) return 'danger'
  if (pct >= 65) return 'warn'
  return 'ok'
}

function parseMetricPercent(val) {
  if (typeof val === 'number' && Number.isFinite(val)) return Math.round(val)
  if (typeof val === 'string') {
    const m = /(\d+(?:\.\d+)?)\s*%/.exec(val)
    if (m) return Math.round(Number(m[1]))
  }
  return null
}

function stripPercentSuffix(val) {
  if (typeof val !== 'string') return ''
  return val.replace(/\s*\(\d+(?:\.\d+)?%\)\s*$/, '').trim()
}

function normalizeMetrics(m) {
  if (!m) return null
  const cpuPct = parseMetricPercent(m.cpuPercent ?? m.cpu)
  const memPct = parseMetricPercent(m.memory?.usedPercent ?? m.memory)
  const diskPct = parseMetricPercent(m.disk?.usedPercent ?? m.disk)
  const memDetail = typeof m.memory === 'string'
    ? stripPercentSuffix(m.memory)
    : (m.memory?.usedBytes != null && m.memory?.totalBytes != null
      ? `${(m.memory.usedBytes / 1073741824).toFixed(1)} / ${(m.memory.totalBytes / 1073741824).toFixed(1)} GiB`
      : '')
  const diskDetail = typeof m.disk === 'string'
    ? stripPercentSuffix(m.disk)
    : (m.disk?.usedBytes != null && m.disk?.totalBytes != null
      ? `${(m.disk.usedBytes / 1073741824).toFixed(1)} / ${(m.disk.totalBytes / 1073741824).toFixed(1)} GiB`
      : '')
  const latency = m.latency ?? (m.latencyMs != null ? `${m.latencyMs} ms` : '-')
  const load = Array.isArray(m.loadAvg) ? m.loadAvg.join(' · ') : (m.load || '-')
  return {
    os: m.os || 'Linux',
    kernelArch: [m.kernel, m.arch].filter(Boolean).join(' · '),
    cpuPct,
    memPct,
    memDetail,
    diskPct,
    diskDetail,
    uptime: m.uptime || '-',
    load,
    latency,
    channels: m.activeChannels ?? '-',
    custom: Array.isArray(m.custom) ? m.custom : [],
    sampledAt: m.sampledAt || '',
  }
}

let toastTimer = null
function showToast(msg, isError = false) {
  clearTimeout(toastTimer)
  state.toast = isError ? '' : msg
  state.error = isError ? msg : ''
  render()
  if (!isError && msg) {
    toastTimer = setTimeout(() => {
      state.toast = ''
      render()
    }, 3500)
  }
}

async function callAppTool(name, args = {}, { silentBusy = false } = {}) {
  if (!silentBusy) {
    state.busy = true
    state.error = ''
    render()
  }
  try {
    const res = await app.callServerTool({ name, arguments: args })
    if (res?.isError) {
      const msg = res.content?.map(c => c.text).join('\n') || 'Operation failed'
      throw new Error(msg)
    }
    return res?.structuredContent ?? null
  } catch (err) {
    state.error = err?.message || String(err)
    throw err
  } finally {
    if (!silentBusy) {
      state.busy = false
      render()
    }
  }
}

async function refreshSnapshot() {
  const snap = await callAppTool('app_ssh_snapshot', {})
  if (snap) {
    state.snapshot = snap
    const hosts = snap.hosts || []
    if (!state.selectedAlias || !hosts.some(h => h.alias === state.selectedAlias)) {
      state.selectedAlias = snap.activeAlias || hosts[0]?.alias || ''
    }
    if (snap.dshMigration?.sourcePolicyPath && !state.migrationSourcePath) {
      state.migrationSourcePath = snap.dshMigration.sourcePolicyPath
    }
  }
  render()
}

function selectedHost() {
  return (state.snapshot?.hosts || []).find(h => h.alias === state.selectedAlias) || null
}

async function saveHostPolicyFields(alias, fields) {
  const snap = await callAppTool('app_ssh_save_host_policy', { alias, ...fields })
  if (snap) state.snapshot = snap
  showToast(t('toast.saved', { target: alias }))
}

async function saveGlobalSettings(fields) {
  const snap = await callAppTool('app_ssh_save_global_policy', fields)
  if (snap) state.snapshot = snap
  showToast(t('toast.saved', { target: t('nav.config') }))
}

async function startConnect(alias) {
  const res = await callAppTool('app_ssh_connect_start', { alias, authorizeAgent: true })
  if (res?.state === 'challenge') {
    state.challenge = { alias, ...res.challenge }
    render()
  } else {
    state.challenge = null
    await refreshSnapshot()
    showToast(t('toast.connected', { alias }))
  }
}

async function submitChallenge(value, { save = false, remember = true } = {}) {
  if (!state.challenge) return
  const { alias, id } = state.challenge
  const res = await callAppTool('app_ssh_connect_respond', { alias, id, value, save, remember })
  if (res?.state === 'challenge') {
    state.challenge = { alias, ...res.challenge }
    render()
  } else {
    state.challenge = null
    await refreshSnapshot()
    showToast(t('toast.connected', { alias }))
  }
}

async function disconnectHost(alias) {
  stopMetricsAuto()
  const res = await callAppTool('app_ssh_disconnect', { alias })
  if (res?.snapshot) state.snapshot = res.snapshot
  showToast(t('toast.disconnected', { alias }))
}

async function loadMetrics(alias, { silent = false } = {}) {
  if (!alias) return
  const m = await callAppTool('app_ssh_metrics', { alias }, { silentBusy: silent })
  if (m) {
    state.metricsByAlias[alias] = { ...m, sampledAt: new Date().toLocaleTimeString() }
  }
  render()
}

function stopMetricsAuto() {
  state.metricsAuto = false
  if (state.metricsTimer) {
    clearInterval(state.metricsTimer)
    state.metricsTimer = null
  }
}

function toggleMetricsAuto(alias) {
  if (state.metricsAuto) {
    stopMetricsAuto()
    render()
    return
  }
  state.metricsAuto = true
  void loadMetrics(alias)
  state.metricsTimer = setInterval(() => {
    const h = selectedHost()
    if (!h?.connected || state.nav !== 'hosts' || state.hostSubTab !== 'metrics') {
      stopMetricsAuto()
      render()
      return
    }
    void loadMetrics(h.alias, { silent: true })
  }, 5000)
  render()
}

async function copyText(str) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(str)
      return true
    }
  } catch { /* fallback below */ }
  const ta = document.createElement('textarea')
  ta.value = str
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  try {
    document.execCommand('copy')
    return true
  } catch {
    return false
  } finally {
    ta.remove()
  }
}

function buildSshCommand(alias) {
  const customCfg = state.snapshot?.customConfigPath || ''
  if (customCfg) {
    const quoted = customCfg.includes(' ') ? `"${customCfg}"` : customCfg
    return `ssh -F ${quoted} ${alias}`
  }
  return `ssh ${alias}`
}

function joinRemotePath(basePath, name) {
  const base = String(basePath || '.').replace(/\/+$/, '')
  if (!base || base === '.') return name
  if (base === '/') return `/${name}`
  return `${base}/${name}`
}

async function loadSftp(alias, targetPath = '.') {
  const res = await callAppTool('app_ssh_sftp_list', { alias, path: targetPath })
  state.sftpPath = res?.path || targetPath
  state.sftpParent = res?.parent || ''
  state.sftpEntries = res?.entries || []
  render()
}

async function previewSftpFile(alias, remotePath) {
  const res = await callAppTool('app_ssh_sftp_read_text', { alias, path: remotePath })
  if (res) {
    state.sftpPreview = res
    render()
  }
}

async function downloadSftpFile(alias, remotePath) {
  const res = await callAppTool('app_ssh_sftp_download', { alias, path: remotePath })
  if (!res?.base64) return
  const bin = atob(res.base64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  const blob = new Blob([bytes])
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = res.name || 'download'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  showToast(t('toast.downloaded', { name: res.name }))
}

async function uploadSftpFile(alias, file) {
  if (!file) return
  if (file.size > 8 * 1024 * 1024) {
    showToast(t('toast.fileTooLarge'), true)
    return
  }
  const buf = await file.arrayBuffer()
  const bytes = new Uint8Array(buf)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  const base64 = btoa(binary)
  const res = await callAppTool('app_ssh_sftp_upload', {
    alias,
    dir: state.sftpPath || '.',
    name: file.name,
    base64,
    overwrite: true,
  })
  if (res) {
    showToast(t('toast.uploaded', { name: file.name, size: formatBytes(res.size ?? file.size) }))
    await loadSftp(alias, state.sftpPath || '.')
  }
}

async function submitSftpDialog(e) {
  e.preventDefault()
  const dlg = state.sftpDialog
  const h = selectedHost()
  if (!dlg || !h) return
  if (dlg.kind === 'mkdir') {
    const name = new FormData(e.target).get('name')?.toString().trim() || ''
    if (!name) return
    const res = await callAppTool('app_ssh_sftp_mkdir', { alias: h.alias, dir: state.sftpPath || '.', name })
    if (res) {
      state.sftpDialog = null
      showToast(t('toast.folderCreated', { name }))
      await loadSftp(h.alias, state.sftpPath || '.')
    }
    return
  }
  if (dlg.kind === 'rename') {
    const newName = new FormData(e.target).get('name')?.toString().trim() || ''
    if (!newName) return
    const res = await callAppTool('app_ssh_sftp_rename', { alias: h.alias, path: dlg.targetPath, newName })
    if (res) {
      state.sftpDialog = null
      if (state.sftpPreview?.path === dlg.targetPath) state.sftpPreview = null
      showToast(t('toast.renamed', { name: newName }))
      await loadSftp(h.alias, state.sftpPath || '.')
    }
    return
  }
  if (dlg.kind === 'delete') {
    const res = await callAppTool('app_ssh_sftp_remove', {
      alias: h.alias,
      path: dlg.targetPath,
      kind: dlg.targetKind || 'file',
    })
    if (res) {
      state.sftpDialog = null
      if (state.sftpPreview?.path === dlg.targetPath) state.sftpPreview = null
      showToast(t('toast.deleted', { path: dlg.targetPath }))
      await loadSftp(h.alias, state.sftpPath || '.')
    }
  }
}

async function runMigration(dryRun) {
  const res = await callAppTool('app_ssh_migrate_dsh', {
    ...(state.migrationSourcePath.trim() ? { sourcePolicyPath: state.migrationSourcePath.trim() } : {}),
    strategy: state.migrationStrategy,
    migrateVault: state.migrateVault,
    dryRun,
  })
  state.migrationReport = res
  if (!dryRun) {
    await refreshSnapshot()
    showToast(t('toast.migrated', {
      hosts: (res?.policy?.hostsAdded?.length || 0) + (res?.policy?.hostsUpdated?.length || 0),
      vault: res?.vault?.copied?.length || 0,
    }))
  } else {
    render()
  }
}

async function attachHostContext(alias) {
  if (!state.capabilities?.updateModelContext) return
  await app.updateModelContext({
    content: [
      {
        type: 'text',
        text: `Active SSH host selected by user: ${alias}. Use ssh_status/ssh_connect/ssh_exec with host="${alias}".`,
        _meta: { 'com.google.antigravity/ui': { label: `SSH: ${alias}` } },
      },
    ],
  })
  showToast(t('toast.attached', { alias }))
}

async function submitHostModal(e) {
  e.preventDefault()
  const form = e.target
  const fields = {
    Host: form.querySelector('[name="Host"]').value.trim(),
    HostName: form.querySelector('[name="HostName"]').value.trim(),
    User: form.querySelector('[name="User"]').value.trim(),
    Port: form.querySelector('[name="Port"]').value.trim(),
    IdentityFile: form.querySelector('[name="IdentityFile"]').value.trim(),
    ProxyJump: form.querySelector('[name="ProxyJump"]').value.trim(),
  }
  const origAlias = state.hostModal?.mode === 'edit' ? state.hostModal.alias : ''
  const snap = await callAppTool('app_ssh_save_host_config', { alias: origAlias, fields })
  if (snap) {
    state.snapshot = snap
    state.selectedAlias = fields.Host || state.selectedAlias
  }
  state.hostModal = null
  showToast(t('toast.hostSaved'))
}

function highlightSshConfig(rawText) {
  if (!rawText) return `<span class="muted">${escapeHtml(t('config.rawEmpty'))}</span>`
  return rawText.split(/\r?\n/).map(line => {
    const trimmed = line.trim()
    if (!trimmed) return ''
    if (trimmed.startsWith('#')) return `<span class="hl-comment">${escapeHtml(line)}</span>`
    const m = /^(\s*)([A-Za-z]+)(\s+)(.*)$/.exec(line)
    if (!m) return escapeHtml(line)
    const [, indent, key, sep, val] = m
    if (key.toLowerCase() === 'host') {
      return `${escapeHtml(indent)}<span class="hl-host">${escapeHtml(key)}</span>${escapeHtml(sep)}<span class="hl-alias">${escapeHtml(val)}</span>`
    }
    return `${escapeHtml(indent)}<span class="hl-key">${escapeHtml(key)}</span>${escapeHtml(sep)}<span class="hl-val">${escapeHtml(val)}</span>`
  }).join('\n')
}

function renderHostGeneral(host) {
  const snap = state.snapshot
  const globalMode = snap?.globalPolicy?.connectionMode || 'shared'
  const vaultText = !snap?.vaultAvailable
    ? t('general.vaultUnavailable')
    : (host.hasSavedPassword
      ? t('general.vaultSaved', { backend: snap.vaultBackend })
      : t('general.vaultNotSaved', { backend: snap.vaultBackend }))

  return `
    <div class="panel-section">
      <div class="section-head">
        <h4>${escapeHtml(t('general.endpointTitle'))}</h4>
        ${host.editable ? `<button class="btn sm" id="btn-edit-host">${ICONS.edit} ${escapeHtml(t('actions.editHost'))}</button>` : ''}
      </div>
      <div class="kv-grid">
        <div class="kv"><span class="k">${escapeHtml(t('general.hostName'))}</span><code class="v">${escapeHtml(host.hostName)}</code></div>
        <div class="kv"><span class="k">${escapeHtml(t('general.user'))}</span><code class="v">${escapeHtml(host.user || '-')}</code></div>
        <div class="kv"><span class="k">${escapeHtml(t('general.port'))}</span><code class="v">${escapeHtml(host.port || '22')}</code></div>
        <div class="kv"><span class="k">${escapeHtml(t('general.identityFile'))}</span><code class="v">${escapeHtml(host.identityFile || '-')}</code></div>
        <div class="kv"><span class="k">${escapeHtml(t('general.proxyJump'))}</span><code class="v">${escapeHtml(host.proxyJump || '-')}</code></div>
        <div class="kv"><span class="k">${escapeHtml(t('general.vaultStatus'))}</span><span class="v ${host.hasSavedPassword ? 'text-ok' : 'muted'}">${escapeHtml(vaultText)}</span></div>
      </div>
    </div>

    <div class="panel-section">
      <h4>${escapeHtml(t('general.agentSection'))}</h4>
      <label class="switch-row">
        <div>
          <div class="switch-title">${escapeHtml(t('general.autoConnectLabel'))}</div>
          <div class="switch-desc">${escapeHtml(t('general.autoConnectDesc'))}</div>
        </div>
        <input type="checkbox" class="switch-input" id="field-autoconnect" ${host.policy?.autoConnect ? 'checked' : ''} />
      </label>

      <div class="form-2col">
        <label class="field">
          <span>${escapeHtml(t('general.connModeLabel'))}</span>
          <select id="field-connmode">
            <option value="inherit" ${host.policy?.connectionMode === 'inherit' ? 'selected' : ''}>${escapeHtml(t('general.connModeInherit', { mode: globalMode }))}</option>
            <option value="shared" ${host.policy?.connectionMode === 'shared' ? 'selected' : ''}>${escapeHtml(t('general.connModeShared'))}</option>
            <option value="isolated" ${host.policy?.connectionMode === 'isolated' ? 'selected' : ''}>${escapeHtml(t('general.connModeIsolated'))}</option>
          </select>
        </label>
        <label class="field">
          <span>${escapeHtml(t('general.defaultCwdLabel'))}</span>
          <input type="text" id="field-cwd" value="${escapeHtml(host.policy?.defaultCwd || '')}" placeholder="${escapeHtml(t('general.defaultCwdPlaceholder'))}" />
        </label>
      </div>
      <label class="field" style="margin-top:10px">
        <span>${escapeHtml(t('general.noteLabel'))}</span>
        <input type="text" id="field-note" value="${escapeHtml(host.policy?.note || '')}" placeholder="${escapeHtml(t('general.notePlaceholder'))}" />
      </label>
      <div class="form-footer">
        <button class="btn primary" id="btn-save-policy">${escapeHtml(t('actions.save'))}</button>
      </div>
    </div>
  `
}

function renderHostMetrics(host) {
  if (!host.connected) {
    return `<div class="empty-card">${escapeHtml(t('metrics.notConnected'))}</div>`
  }
  const m = normalizeMetrics(state.metricsByAlias[host.alias])

  return `
    <div class="toolbar">
      <button class="btn primary sm" id="btn-sample-metrics">${ICONS.refresh} ${escapeHtml(t('actions.sampleMetrics'))}</button>
      <label class="toggle">
        <input type="checkbox" id="chk-metrics-auto" ${state.metricsAuto ? 'checked' : ''} />
        <span>${escapeHtml(t('actions.autoRefresh'))}</span>
      </label>
      ${m?.sampledAt ? `<span class="muted ml-auto">${escapeHtml(t('metrics.updatedAt', { time: m.sampledAt }))}</span>` : ''}
    </div>

    ${!m ? `<div class="empty-card">${escapeHtml(t('metrics.promptSample'))}</div>` : `
      <div class="hud-card">
        <div class="hud-meta">
          <strong>${escapeHtml(m.os)}</strong>
          ${m.kernelArch ? `<span class="muted">${escapeHtml(m.kernelArch)}</span>` : ''}
        </div>

        <div class="gauge-list">
          ${m.cpuPct !== null ? `
            <div class="gauge">
              <div class="gauge-row"><span>${escapeHtml(t('metrics.cpu'))}</span><strong>${m.cpuPct}%</strong></div>
              <div class="gauge-track"><div class="gauge-fill ${barTone(m.cpuPct)}" style="width:${Math.min(100, Math.max(0, m.cpuPct))}%"></div></div>
            </div>
          ` : ''}
          ${m.memPct !== null ? `
            <div class="gauge">
              <div class="gauge-row"><span>${escapeHtml(t('metrics.memory'))} <em class="muted">${escapeHtml(m.memDetail)}</em></span><strong>${m.memPct}%</strong></div>
              <div class="gauge-track"><div class="gauge-fill ${barTone(m.memPct)}" style="width:${Math.min(100, Math.max(0, m.memPct))}%"></div></div>
            </div>
          ` : ''}
          ${m.diskPct !== null ? `
            <div class="gauge">
              <div class="gauge-row"><span>${escapeHtml(t('metrics.disk'))} <em class="muted">${escapeHtml(m.diskDetail)}</em></span><strong>${m.diskPct}%</strong></div>
              <div class="gauge-track"><div class="gauge-fill ${barTone(m.diskPct)}" style="width:${Math.min(100, Math.max(0, m.diskPct))}%"></div></div>
            </div>
          ` : ''}
        </div>

        <div class="stat-chips">
          <div class="chip"><span class="k">${escapeHtml(t('metrics.uptime'))}</span><span class="v">${escapeHtml(m.uptime)}</span></div>
          <div class="chip"><span class="k">${escapeHtml(t('metrics.load'))}</span><span class="v">${escapeHtml(m.load)}</span></div>
          <div class="chip"><span class="k">${escapeHtml(t('metrics.latency'))}</span><span class="v">${escapeHtml(m.latency)}</span></div>
          <div class="chip"><span class="k">${escapeHtml(t('metrics.channels'))}</span><span class="v">${escapeHtml(m.channels)}</span></div>
        </div>
      </div>

      <div class="panel-section" style="margin-top:12px">
        <h4>${escapeHtml(t('metrics.customTitle'))}</h4>
        ${m.custom.length ? `
          <div class="kv-grid">
            ${m.custom.map(c => `
              <div class="kv">
                <span class="k">${escapeHtml(c.label || c.key)}</span>
                <code class="v">${escapeHtml(c.value || c.error || '-')}</code>
              </div>
            `).join('')}
          </div>
        ` : `<div class="muted">${escapeHtml(t('metrics.noCustom'))}</div>`}
      </div>
    `}
  `
}

function renderHostSftp(host) {
  if (!host.connected) {
    return `<div class="empty-card">${escapeHtml(t('sftp.notConnected'))}</div>`
  }
  const isDir = e => e.kind === 'dir' || e.type === 'directory'
  const sorted = [...state.sftpEntries].sort((a, b) => {
    if (isDir(a) !== isDir(b)) return isDir(a) ? -1 : 1
    return String(a.name).localeCompare(String(b.name))
  })
  const prev = state.sftpPreview
  return `
    <div class="toolbar">
      <button class="btn sm" id="btn-sftp-up" ${!state.sftpParent && state.sftpPath === '/' ? 'disabled' : ''}>${escapeHtml(t('actions.up'))}</button>
      <input id="input-sftp-path" type="text" class="flex-1" value="${escapeHtml(state.sftpPath)}" />
      <button class="btn primary sm" id="btn-sftp-go">${escapeHtml(t('actions.go'))}</button>
      <button class="btn sm" id="btn-sftp-mkdir" title="${escapeHtml(t('actions.newFolder'))}">${ICONS.folderPlus} ${escapeHtml(t('actions.newFolder'))}</button>
      <button class="btn sm" id="btn-sftp-upload" title="${escapeHtml(t('sftp.uploadLimitHint'))}">${ICONS.upload} ${escapeHtml(t('actions.upload'))}</button>
      <input id="input-sftp-upload" type="file" style="display:none" />
    </div>
    ${!sorted.length ? `<div class="empty-card">${escapeHtml(t('sftp.emptyDir'))}</div>` : `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${escapeHtml(t('sftp.colName'))}</th>
              <th>${escapeHtml(t('sftp.colType'))}</th>
              <th class="right">${escapeHtml(t('sftp.colSize'))}</th>
              <th class="right">${escapeHtml(t('sftp.colActions'))}</th>
            </tr>
          </thead>
          <tbody>
            ${sorted.map(e => {
              const dir = isDir(e)
              const fullPath = joinRemotePath(state.sftpPath, e.name)
              const kind = e.kind || (dir ? 'dir' : 'file')
              return `
              <tr class="clickable" ${dir ? `data-sftp-dir="${escapeHtml(e.name)}"` : `data-sftp-file="${escapeHtml(fullPath)}"`}>
                <td class="file-cell">${dir ? ICONS.folder : ICONS.file} <span>${escapeHtml(e.name)}</span></td>
                <td class="muted">${escapeHtml(dir ? t('sftp.typeDir') : t('sftp.typeFile'))}</td>
                <td class="right muted">${dir ? '-' : escapeHtml(formatBytes(e.size))}</td>
                <td class="right">
                  <div class="sftp-row-acts">
                    ${!dir ? `<button class="btn xs icon-only" data-sftp-preview="${escapeHtml(fullPath)}" title="${escapeHtml(t('actions.previewFile'))}">${ICONS.eye}</button>` : ''}
                    ${!dir ? `<button class="btn xs icon-only" data-sftp-download="${escapeHtml(fullPath)}" title="${escapeHtml(t('actions.download'))}">${ICONS.download}</button>` : ''}
                    <button class="btn xs icon-only" data-sftp-copy="${escapeHtml(fullPath)}" title="${escapeHtml(t('actions.copyPath'))}">${ICONS.copy}</button>
                    <button class="btn xs icon-only" data-sftp-rename="${escapeHtml(fullPath)}" data-sftp-name="${escapeHtml(e.name)}" title="${escapeHtml(t('actions.rename'))}">${ICONS.edit}</button>
                    <button class="btn xs icon-only danger" data-sftp-delete="${escapeHtml(fullPath)}" data-sftp-name="${escapeHtml(e.name)}" data-sftp-kind="${escapeHtml(kind)}" title="${escapeHtml(t('actions.delete'))}">${ICONS.trash}</button>
                  </div>
                </td>
              </tr>`
            }).join('')}
          </tbody>
        </table>
      </div>
    `}
    ${prev ? `
      <div class="sftp-preview">
        <div class="sftp-preview-head">
          <span class="sftp-preview-path" title="${escapeHtml(prev.path)}">${escapeHtml(prev.path)}</span>
          <span class="muted">${escapeHtml(formatBytes(prev.size))}</span>
          ${prev.truncated ? `<span class="tag info">${escapeHtml(t('sftp.previewTruncated'))}</span>` : ''}
          <button class="btn xs" id="btn-sftp-preview-copy">${ICONS.copy} ${escapeHtml(t('actions.copyPath'))}</button>
          <button class="btn xs" id="btn-sftp-preview-download">${ICONS.download} ${escapeHtml(t('actions.download'))}</button>
          <button class="btn xs icon-only" id="btn-sftp-preview-close" title="${escapeHtml(t('actions.close'))}">${ICONS.close}</button>
        </div>
        <pre class="sftp-preview-body"><code>${escapeHtml(prev.text)}</code></pre>
      </div>
    ` : ''}
  `
}

function renderHostsView() {
  const snap = state.snapshot
  if (!snap) return `<div class="empty-card">Loading…</div>`
  const allHosts = snap.hosts || []
  const q = state.search.trim().toLowerCase()
  const filtered = q
    ? allHosts.filter(h =>
      h.alias.toLowerCase().includes(q)
      || h.hostName.toLowerCase().includes(q)
      || (h.user || '').toLowerCase().includes(q)
      || (h.policy?.note || '').toLowerCase().includes(q))
    : allHosts

  const onlineCount = allHosts.filter(h => h.connected).length
  const autoCount = allHosts.filter(h => h.policy?.autoConnect).length
  const current = selectedHost()
  const canAttach = Boolean(state.capabilities?.updateModelContext)

  return `
    <div class="split-layout">
      <aside class="sidebar">
        <div class="stats-strip">
          <div class="stat-pill"><strong>${allHosts.length}</strong><span>${escapeHtml(t('stats.total'))}</span></div>
          <div class="stat-pill ok"><strong>${onlineCount}</strong><span>${escapeHtml(t('stats.online'))}</span></div>
          <div class="stat-pill info"><strong>${autoCount}</strong><span>${escapeHtml(t('stats.auto'))}</span></div>
        </div>

        <div class="search-box">
          ${ICONS.search}
          <input id="input-search" type="text" value="${escapeHtml(state.search)}" placeholder="${escapeHtml(t('hosts.searchPlaceholder'))}" />
        </div>

        <div class="host-items">
          ${!allHosts.length
            ? `<div class="empty-inline">${escapeHtml(t('hosts.emptyConfig', { path: snap.sshConfigPath }))}</div>`
            : (!filtered.length
              ? `<div class="empty-inline">${escapeHtml(t('hosts.emptyFilter'))}</div>`
              : filtered.map(h => `
                <button class="host-item ${h.alias === state.selectedAlias ? 'selected' : ''}" data-select-host="${escapeHtml(h.alias)}">
                  <div class="host-item-top">
                    <span class="dot ${h.connected ? 'on' : 'off'}"></span>
                    <span class="host-alias">${escapeHtml(h.alias)}</span>
                    ${h.hasSavedPassword ? `<span class="mini-icon" title="${escapeHtml(t('hosts.badgeVault'))}">${ICONS.key}</span>` : ''}
                    ${h.policy?.autoConnect ? `<span class="tag info">${escapeHtml(t('hosts.badgeAuto'))}</span>` : ''}
                  </div>
                  <div class="host-item-sub">${escapeHtml(h.user ? `${h.user}@` : '')}${escapeHtml(h.hostName)}:${escapeHtml(h.port)}</div>
                  ${h.policy?.note ? `<div class="host-item-note">${escapeHtml(h.policy.note)}</div>` : ''}
                </button>
              `).join(''))}
        </div>
      </aside>

      <section class="detail-pane">
        ${!current ? `<div class="empty-card">${escapeHtml(t('hosts.selectHint'))}</div>` : `
          <div class="detail-header">
            <div class="detail-title">
              <div class="detail-title-row">
                <span class="dot lg ${current.connected ? 'on' : 'off'}"></span>
                <h2>${escapeHtml(current.alias)}</h2>
                <span class="tag ${current.connected ? 'ok' : ''}">${escapeHtml(current.connected ? t('hosts.badgeOnline') : t('hosts.badgeOffline'))}</span>
              </div>
              <div class="detail-endpoint">${escapeHtml(current.user ? `${current.user}@` : '')}${escapeHtml(current.hostName)}:${escapeHtml(current.port)}</div>
            </div>
            <div class="detail-actions">
              <button class="btn sm" id="btn-copy-ssh-cmd" title="${escapeHtml(buildSshCommand(current.alias))}">${ICONS.terminal} ${escapeHtml(t('actions.copySshCmd'))}</button>
              ${canAttach ? `<button class="btn" id="btn-attach-host">${ICONS.spark} ${escapeHtml(t('actions.useInChat'))}</button>` : ''}
              ${current.connected
                ? `<button class="btn danger" id="btn-disconnect-host">${escapeHtml(t('actions.disconnect'))}</button>`
                : `<button class="btn primary" id="btn-connect-host" ${state.busy ? 'disabled' : ''}>${escapeHtml(state.busy ? t('actions.connecting') : t('actions.connect'))}</button>`}
            </div>
          </div>

          <div class="subtabs">
            <button class="subtab ${state.hostSubTab === 'general' ? 'active' : ''}" data-subtab="general">${escapeHtml(t('hosts.tabs.general'))}</button>
            <button class="subtab ${state.hostSubTab === 'metrics' ? 'active' : ''}" data-subtab="metrics">${escapeHtml(t('hosts.tabs.metrics'))}</button>
            <button class="subtab ${state.hostSubTab === 'sftp' ? 'active' : ''}" data-subtab="sftp">${escapeHtml(t('hosts.tabs.sftp'))}</button>
            <button class="subtab ${state.hostSubTab === 'raw' ? 'active' : ''}" data-subtab="raw">${escapeHtml(t('hosts.tabs.raw'))}</button>
          </div>

          <div class="subtab-body">
            ${state.hostSubTab === 'general' ? renderHostGeneral(current) : ''}
            ${state.hostSubTab === 'metrics' ? renderHostMetrics(current) : ''}
            ${state.hostSubTab === 'sftp' ? renderHostSftp(current) : ''}
            ${state.hostSubTab === 'raw' ? `<pre class="code-viewer">${highlightSshConfig(snap.sshConfigText)}</pre>` : ''}
          </div>
        `}
      </section>
    </div>
  `
}

function renderConfigView() {
  const snap = state.snapshot
  if (!snap) return ''
  return `
    <div class="single-col">
      <div class="panel-section">
        <h4>${escapeHtml(t('config.title'))}</h4>
        <div class="kv-grid" style="margin-bottom:14px">
          <div class="kv"><span class="k">${escapeHtml(t('config.sshConfigPath'))}</span><code class="v">${escapeHtml(snap.sshConfigPath)}</code></div>
          <div class="kv"><span class="k">${escapeHtml(t('config.policyPath'))}</span><code class="v">${escapeHtml(snap.policyPath)}</code></div>
        </div>
        <div class="form-2col">
          <label class="field">
            <span>${escapeHtml(t('config.globalMode'))}</span>
            <select id="global-mode">
              <option value="shared" ${snap.globalPolicy?.connectionMode === 'shared' ? 'selected' : ''}>${escapeHtml(t('general.connModeShared'))}</option>
              <option value="isolated" ${snap.globalPolicy?.connectionMode === 'isolated' ? 'selected' : ''}>${escapeHtml(t('general.connModeIsolated'))}</option>
            </select>
          </label>
          <label class="field">
            <span>${escapeHtml(t('config.standbyIdle'))}</span>
            <input type="number" id="global-idle" min="0" max="1440" value="${escapeHtml(snap.globalPolicy?.standbyIdleMin ?? 15)}" />
          </label>
        </div>
        <div class="form-footer">
          <button class="btn primary" id="btn-save-global">${escapeHtml(t('actions.save'))}</button>
        </div>
      </div>

      <div class="panel-section">
        <h4>${escapeHtml(t('config.rawTitle'))}</h4>
        <pre class="code-viewer">${highlightSshConfig(snap.sshConfigText)}</pre>
      </div>
    </div>
  `
}

function renderMigrateView() {
  const dsh = state.snapshot?.dshMigration
  const rep = state.migrationReport
  return `
    <div class="single-col">
      <div class="panel-section">
        <div class="migrate-hero">
          <div>
            <h3>${escapeHtml(t('migrate.title'))}</h3>
            <p class="muted">${escapeHtml(t('migrate.subtitle'))}</p>
          </div>
          <span class="tag ${dsh?.available ? 'ok' : ''}">${escapeHtml(dsh?.available ? t('migrate.detected') : t('migrate.notDetected'))}</span>
        </div>

        <div class="steps-row">
          <span class="step-pill">${escapeHtml(t('migrate.step1'))}</span>
          <span class="step-pill">${escapeHtml(t('migrate.step2'))}</span>
          <span class="step-pill">${escapeHtml(t('migrate.step3'))}</span>
        </div>

        <div class="form-2col" style="margin-top:14px">
          <label class="field">
            <span>${escapeHtml(t('migrate.sourcePathLabel'))}</span>
            <input id="mig-path" type="text" value="${escapeHtml(state.migrationSourcePath || dsh?.sourcePolicyPath || '')}" placeholder="~/.ssh/dsh-ssh.json" />
          </label>
          <label class="field">
            <span>${escapeHtml(t('migrate.strategyLabel'))}</span>
            <select id="mig-strategy">
              <option value="merge" ${state.migrationStrategy === 'merge' ? 'selected' : ''}>${escapeHtml(t('migrate.strategyMerge'))}</option>
              <option value="overwrite" ${state.migrationStrategy === 'overwrite' ? 'selected' : ''}>${escapeHtml(t('migrate.strategyOverwrite'))}</option>
            </select>
          </label>
        </div>

        <label class="switch-row" style="margin-top:12px">
          <div class="switch-title">${escapeHtml(t('migrate.vaultToggle'))}</div>
          <input id="mig-vault" type="checkbox" class="switch-input" ${state.migrateVault ? 'checked' : ''} />
        </label>

        <div class="form-footer">
          <button class="btn" id="btn-mig-preview">${escapeHtml(t('actions.preview'))}</button>
          <button class="btn primary" id="btn-mig-apply">${escapeHtml(t('actions.migrateNow'))}</button>
        </div>
      </div>

      ${rep ? `
        <div class="panel-section">
          <h4>${escapeHtml(rep.dryRun ? t('migrate.previewTitle') : t('migrate.doneTitle'))}</h4>
          <div class="kpi-grid">
            <div class="kpi"><strong>+${rep.policy?.hostsAdded?.length || 0}</strong><span>${escapeHtml(t('migrate.hostsAdded'))}</span></div>
            <div class="kpi"><strong>${rep.policy?.hostsUpdated?.length || 0}</strong><span>${escapeHtml(t('migrate.hostsUpdated'))}</span></div>
            <div class="kpi"><strong>+${rep.policy?.metricsAdded?.length || 0}</strong><span>${escapeHtml(t('migrate.metricsAdded'))}</span></div>
            <div class="kpi"><strong>${rep.dryRun ? (rep.vault?.eligible?.length || 0) : (rep.vault?.copied?.length || 0)}</strong><span>${escapeHtml(rep.dryRun ? t('migrate.vaultEligible') : t('migrate.vaultCopied'))}</span></div>
          </div>
          ${rep.backupPath ? `<p class="muted" style="margin-top:10px">${escapeHtml(t('migrate.backupCreated', { path: rep.backupPath }))}</p>` : ''}
          ${rep.warnings?.length ? `<div class="banner warn" style="margin-top:10px;border-radius:6px">${rep.warnings.map(escapeHtml).join('<br/>')}</div>` : ''}
          <details class="raw-details">
            <summary>${escapeHtml(t('migrate.rawDetails'))}</summary>
            <pre class="code-viewer">${escapeHtml(JSON.stringify(rep, null, 2))}</pre>
          </details>
        </div>
      ` : ''}
    </div>
  `
}

function renderHostModal() {
  const m = state.hostModal
  if (!m) return ''
  const f = m.fields || {}
  return `
    <div class="modal-backdrop">
      <form class="modal" id="form-host-modal">
        <h3>${escapeHtml(m.mode === 'edit' ? t('modal.editHostTitle', { alias: m.alias }) : t('modal.newHostTitle'))}</h3>
        <div class="form-2col">
          <label class="field">
            <span>${escapeHtml(t('modal.aliasLabel'))} *</span>
            <input name="Host" type="text" required value="${escapeHtml(f.Host || '')}" placeholder="${escapeHtml(t('modal.aliasPlaceholder'))}" />
          </label>
          <label class="field">
            <span>${escapeHtml(t('general.hostName'))} *</span>
            <input name="HostName" type="text" required value="${escapeHtml(f.HostName || '')}" placeholder="192.168.1.10" />
          </label>
          <label class="field">
            <span>${escapeHtml(t('general.user'))}</span>
            <input name="User" type="text" value="${escapeHtml(f.User || '')}" placeholder="root" />
          </label>
          <label class="field">
            <span>${escapeHtml(t('general.port'))}</span>
            <input name="Port" type="text" value="${escapeHtml(f.Port || '22')}" placeholder="22" />
          </label>
          <label class="field">
            <span>${escapeHtml(t('general.identityFile'))}</span>
            <input name="IdentityFile" type="text" value="${escapeHtml(f.IdentityFile || '')}" placeholder="~/.ssh/id_ed25519" />
          </label>
          <label class="field">
            <span>${escapeHtml(t('general.proxyJump'))}</span>
            <input name="ProxyJump" type="text" value="${escapeHtml(f.ProxyJump || '')}" placeholder="bastion" />
          </label>
        </div>
        <div class="form-footer">
          <button type="button" class="btn" id="btn-host-modal-cancel">${escapeHtml(t('actions.cancel'))}</button>
          <button type="submit" class="btn primary">${escapeHtml(t('actions.save'))}</button>
        </div>
      </form>
    </div>
  `
}

function renderChallengeModal() {
  const c = state.challenge
  if (!c) return ''
  if (c.kind === 'host-key') {
    return `
      <div class="modal-backdrop">
        <div class="modal">
          <h3>${escapeHtml(t('modal.hostKeyTitle', { alias: c.alias }))}</h3>
          <div class="kv-grid" style="margin:12px 0">
            <div class="kv"><span class="k">${escapeHtml(t('modal.hostKeyTarget'))}</span><code class="v">${escapeHtml(c.target)}</code></div>
            <div class="kv"><span class="k">${escapeHtml(t('modal.hostKeyFp'))}</span><code class="v">${escapeHtml(c.fingerprint)} (${escapeHtml(c.keyType)})</code></div>
          </div>
          <div class="form-footer">
            <button class="btn" id="challenge-cancel">${escapeHtml(t('actions.reject'))}</button>
            <button class="btn primary" id="challenge-trust">${escapeHtml(t('actions.trustConnect'))}</button>
          </div>
        </div>
      </div>
    `
  }
  return `
    <div class="modal-backdrop">
      <div class="modal">
        <h3>${escapeHtml(t('modal.authTitle', { alias: c.alias }))}</h3>
        <p class="muted" style="margin:6px 0 10px">${escapeHtml(c.prompt || `${c.kind}: ${c.target}`)}</p>
        <input id="challenge-secret" type="password" autocomplete="off" placeholder="${escapeHtml(t('modal.authPlaceholder'))}" />
        ${c.canSave ? `<label class="toggle" style="margin-top:10px"><input id="challenge-save" type="checkbox" checked /><span>${escapeHtml(t('modal.saveToVault'))}</span></label>` : ''}
        <div class="form-footer">
          <button class="btn" id="challenge-cancel">${escapeHtml(t('actions.cancel'))}</button>
          <button class="btn primary" id="challenge-submit">${escapeHtml(t('actions.submit'))}</button>
        </div>
      </div>
    </div>
  `
}

function renderSftpDialogModal() {
  const dlg = state.sftpDialog
  if (!dlg) return ''
  if (dlg.kind === 'delete') {
    return `
      <div class="modal-backdrop">
        <form class="modal" id="form-sftp-dialog">
          <h3>${escapeHtml(t('modal.deleteTitle'))}</h3>
          <p class="muted" style="margin:8px 0 14px">${escapeHtml(t('modal.deleteConfirm', { path: dlg.targetPath }))}</p>
          <div class="form-footer">
            <button type="button" class="btn" id="btn-sftp-dialog-cancel">${escapeHtml(t('actions.cancel'))}</button>
            <button type="submit" class="btn danger">${escapeHtml(t('actions.confirmDelete'))}</button>
          </div>
        </form>
      </div>
    `
  }
  const isMkdir = dlg.kind === 'mkdir'
  return `
    <div class="modal-backdrop">
      <form class="modal" id="form-sftp-dialog">
        <h3>${escapeHtml(isMkdir ? t('modal.mkdirTitle') : t('modal.renameTitle', { name: dlg.targetName }))}</h3>
        <label class="field">
          <span>${escapeHtml(isMkdir ? t('modal.folderNameLabel') : t('modal.newNameLabel'))}</span>
          <input name="name" id="input-sftp-dialog-name" type="text" required value="${escapeHtml(isMkdir ? '' : dlg.targetName)}" placeholder="${escapeHtml(isMkdir ? t('modal.folderNamePlaceholder') : dlg.targetName)}" />
        </label>
        <div class="form-footer">
          <button type="button" class="btn" id="btn-sftp-dialog-cancel">${escapeHtml(t('actions.cancel'))}</button>
          <button type="submit" class="btn primary">${escapeHtml(t('actions.submit'))}</button>
        </div>
      </form>
    </div>
  `
}

function renderMiniCard() {
  const md = state.miniData
  const data = md?.status || {}
  const hostAlias = md?.host || data.host || state.snapshot?.activeAlias || 'SSH'
  const canAttach = Boolean(state.capabilities?.updateModelContext)

  if (md?.isMetrics || data.cpu != null || data.memory != null) {
    const m = normalizeMetrics(data)
    return `
      <div class="mini-hud">
        <div class="mini-head">
          <div class="mini-title">
            <span class="dot on"></span>
            <strong>${escapeHtml(hostAlias)}</strong>
            <span class="mini-os">${escapeHtml(m.os)}</span>
          </div>
          <div class="mini-actions">
            <span class="tag">${escapeHtml(m.latency)}</span>
            <button class="btn sm icon-only" id="btn-mini-copy-ssh" title="${escapeHtml(t('actions.copySshCmd'))}">${ICONS.terminal}</button>
            ${canAttach ? `<button class="btn sm" id="btn-mini-attach">${ICONS.spark} ${escapeHtml(t('actions.useInChat'))}</button>` : ''}
            <button class="btn sm icon-only" id="btn-mini-refresh" title="${escapeHtml(t('actions.refresh'))}" ${state.busy ? 'disabled' : ''}>${ICONS.refresh}</button>
          </div>
        </div>
        <div class="tri-gauges">
          ${m.cpuPct !== null ? `
            <div class="tri-g">
              <div class="tri-top"><span>${escapeHtml(t('metrics.cpu'))}</span><strong>${m.cpuPct}%</strong></div>
              <div class="tri-track"><div class="gauge-fill ${barTone(m.cpuPct)}" style="width:${Math.min(100, Math.max(0, m.cpuPct))}%"></div></div>
              <div class="tri-sub">${escapeHtml(m.load)}</div>
            </div>
          ` : ''}
          ${m.memPct !== null ? `
            <div class="tri-g">
              <div class="tri-top"><span>${escapeHtml(t('metrics.memory'))}</span><strong>${m.memPct}%</strong></div>
              <div class="tri-track"><div class="gauge-fill ${barTone(m.memPct)}" style="width:${Math.min(100, Math.max(0, m.memPct))}%"></div></div>
              <div class="tri-sub">${escapeHtml(m.memDetail || '-')}</div>
            </div>
          ` : ''}
          ${m.diskPct !== null ? `
            <div class="tri-g">
              <div class="tri-top"><span>${escapeHtml(t('metrics.disk'))}</span><strong>${m.diskPct}%</strong></div>
              <div class="tri-track"><div class="gauge-fill ${barTone(m.diskPct)}" style="width:${Math.min(100, Math.max(0, m.diskPct))}%"></div></div>
              <div class="tri-sub">${escapeHtml(m.diskDetail || '-')}</div>
            </div>
          ` : ''}
        </div>
        <div class="mini-foot">
          <span>${escapeHtml(t('metrics.uptime'))}: <strong>${escapeHtml(m.uptime)}</strong></span>
          <span>${escapeHtml(t('metrics.channels'))}: <strong>${escapeHtml(m.channels)}</strong></span>
        </div>
      </div>
    `
  }

  const isConn = Boolean(data.connected)
  const autoList = Array.isArray(data.autoConnectHosts) ? data.autoConnectHosts : []
  return `
    <div class="mini-hud">
      <div class="mini-head">
        <div class="mini-title">
          <span class="dot ${isConn ? 'on' : 'off'}"></span>
          <strong>${escapeHtml(isConn ? hostAlias : t('appTitle'))}</strong>
          <span class="tag ${isConn ? 'ok' : ''}">${escapeHtml(isConn ? t('hosts.badgeOnline') : t('hosts.badgeOffline'))}</span>
        </div>
        <div class="mini-actions">
          ${isConn ? `<button class="btn sm icon-only" id="btn-mini-copy-ssh" title="${escapeHtml(t('actions.copySshCmd'))}">${ICONS.terminal}</button>` : ''}
          ${isConn && canAttach ? `<button class="btn sm" id="btn-mini-attach">${ICONS.spark} ${escapeHtml(t('actions.useInChat'))}</button>` : ''}
          ${isConn ? `<button class="btn sm primary" id="btn-mini-metrics">${escapeHtml(t('actions.sampleMetrics'))}</button>` : ''}
        </div>
      </div>
      ${!isConn && autoList.length ? `
        <div class="mini-foot">
          <span>${escapeHtml(t('stats.auto'))}: ${autoList.map(h => `<code>${escapeHtml(h.alias)}</code>`).join(' ')}</span>
        </div>
      ` : ''}
    </div>
  `
}

function render() {
  const root = document.getElementById('app')
  if (!root) return
  if (state.mode === 'mini') {
    root.innerHTML = `
      <div class="mini-wrap">
        ${state.error ? `<div class="banner error">${escapeHtml(state.error)}</div>` : ''}
        ${state.toast ? `<div class="banner ok">${escapeHtml(state.toast)}</div>` : ''}
        ${renderMiniCard()}
      </div>
    `
    bindEvents(root)
    return
  }
  root.innerHTML = `
    <div class="shell">
      <header class="topbar">
        <div class="brand">
          <span class="brand-icon">${ICONS.logo}</span>
          <strong>${escapeHtml(t('appTitle'))}</strong>
          ${state.snapshot?.activeAlias ? `<span class="tag ok"><span class="dot on"></span> ${escapeHtml(t('activeTag', { alias: state.snapshot.activeAlias }))}</span>` : ''}
        </div>

        <nav class="segmented">
          <button class="seg-btn ${state.nav === 'hosts' ? 'active' : ''}" data-nav="hosts">${escapeHtml(t('nav.hosts'))}</button>
          <button class="seg-btn ${state.nav === 'config' ? 'active' : ''}" data-nav="config">${escapeHtml(t('nav.config'))}</button>
          <button class="seg-btn ${state.nav === 'migrate' ? 'active' : ''}" data-nav="migrate">${escapeHtml(t('nav.migrate'))}</button>
        </nav>

        <div class="top-actions">
          <div class="lang-switch" role="group" aria-label="Language">
            ${Object.values(LOCALES).map(l => `
              <button class="lang-btn ${state.locale === l.code ? 'active' : ''}" data-locale="${l.code}">${l.label}</button>
            `).join('')}
          </div>
          <button class="btn sm" id="btn-new-host">${ICONS.plus} ${escapeHtml(t('actions.newHost'))}</button>
          <button class="btn sm icon-only" id="btn-refresh" title="${escapeHtml(t('actions.refresh'))}" ${state.busy ? 'disabled' : ''}>${ICONS.refresh}</button>
        </div>
      </header>

      ${state.error ? `<div class="banner error">${escapeHtml(state.error)}</div>` : ''}
      ${state.toast ? `<div class="banner ok">${escapeHtml(state.toast)}</div>` : ''}

      <main class="main">
        ${state.nav === 'hosts' ? renderHostsView() : ''}
        ${state.nav === 'config' ? renderConfigView() : ''}
        ${state.nav === 'migrate' ? renderMigrateView() : ''}
      </main>
    </div>
    ${renderHostModal()}
    ${renderChallengeModal()}
    ${renderSftpDialogModal()}
  `
  bindEvents(root)
}

function bindEvents(root) {
  root.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopMetricsAuto()
      state.nav = btn.dataset.nav
      render()
    })
  })
  root.querySelectorAll('[data-locale]').forEach(btn => {
    btn.addEventListener('click', () => setLocale(btn.dataset.locale))
  })
  root.querySelector('#btn-refresh')?.addEventListener('click', () => { void refreshSnapshot() })
  root.querySelector('#btn-new-host')?.addEventListener('click', () => {
    state.hostModal = { mode: 'new', alias: '', fields: { Port: '22' } }
    render()
  })
  root.querySelector('#input-search')?.addEventListener('input', e => {
    state.search = e.target.value
    render()
    const el = root.querySelector('#input-search')
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length) }
  })
  root.querySelectorAll('[data-select-host]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopMetricsAuto()
      state.selectedAlias = btn.dataset.selectHost
      state.sftpPath = '.'
      state.sftpEntries = []
      state.sftpPreview = null
      render()
    })
  })
  root.querySelectorAll('[data-subtab]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopMetricsAuto()
      state.hostSubTab = btn.dataset.subtab
      render()
      const h = selectedHost()
      if (h?.connected && state.hostSubTab === 'metrics' && !state.metricsByAlias[h.alias]) {
        void loadMetrics(h.alias)
      }
      if (h?.connected && state.hostSubTab === 'sftp' && !state.sftpEntries.length) {
        void loadSftp(h.alias, state.sftpPath)
      }
    })
  })
  root.querySelector('#btn-connect-host')?.addEventListener('click', () => {
    const h = selectedHost()
    if (h) void startConnect(h.alias)
  })
  root.querySelector('#btn-disconnect-host')?.addEventListener('click', () => {
    const h = selectedHost()
    if (h) void disconnectHost(h.alias)
  })
  root.querySelector('#btn-copy-ssh-cmd')?.addEventListener('click', async () => {
    const h = selectedHost()
    if (!h) return
    const cmd = buildSshCommand(h.alias)
    await copyText(cmd)
    showToast(t('toast.sshCmdCopied', { cmd }))
  })
  root.querySelector('#btn-mini-copy-ssh')?.addEventListener('click', async () => {
    const alias = state.miniData?.host || state.miniData?.status?.host || state.snapshot?.activeAlias
    if (!alias) return
    const cmd = buildSshCommand(alias)
    await copyText(cmd)
    showToast(t('toast.sshCmdCopied', { cmd }))
  })
  root.querySelector('#btn-attach-host')?.addEventListener('click', () => {
    const h = selectedHost()
    if (h) void attachHostContext(h.alias)
  })
  root.querySelector('#btn-edit-host')?.addEventListener('click', () => {
    const h = selectedHost()
    if (!h) return
    state.hostModal = {
      mode: 'edit',
      alias: h.alias,
      fields: {
        Host: h.alias,
        HostName: h.hostName,
        User: h.user,
        Port: h.port,
        IdentityFile: h.identityFile,
        ProxyJump: h.proxyJump,
      },
    }
    render()
  })
  root.querySelector('#field-autoconnect')?.addEventListener('change', e => {
    const h = selectedHost()
    if (h) void saveHostPolicyFields(h.alias, { autoConnect: e.target.checked })
  })
  root.querySelector('#btn-save-policy')?.addEventListener('click', () => {
    const h = selectedHost()
    if (!h) return
    void saveHostPolicyFields(h.alias, {
      autoConnect: Boolean(root.querySelector('#field-autoconnect')?.checked),
      connectionMode: root.querySelector('#field-connmode')?.value || 'inherit',
      defaultCwd: root.querySelector('#field-cwd')?.value || '',
      note: root.querySelector('#field-note')?.value || '',
    })
  })
  root.querySelector('#btn-sample-metrics')?.addEventListener('click', () => {
    const h = selectedHost()
    if (h) void loadMetrics(h.alias)
  })
  root.querySelector('#chk-metrics-auto')?.addEventListener('change', () => {
    const h = selectedHost()
    if (h) toggleMetricsAuto(h.alias)
  })
  root.querySelector('#btn-sftp-go')?.addEventListener('click', () => {
    const h = selectedHost()
    const p = root.querySelector('#input-sftp-path')?.value || '.'
    if (h) void loadSftp(h.alias, p)
  })
  root.querySelector('#input-sftp-path')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const h = selectedHost()
      if (h) void loadSftp(h.alias, e.target.value || '.')
    }
  })
  root.querySelector('#btn-sftp-mkdir')?.addEventListener('click', () => {
    state.sftpDialog = { kind: 'mkdir', targetPath: state.sftpPath || '.', targetName: '', targetKind: 'dir' }
    render()
    root.querySelector('#input-sftp-dialog-name')?.focus()
  })
  root.querySelector('#btn-sftp-upload')?.addEventListener('click', () => {
    root.querySelector('#input-sftp-upload')?.click()
  })
  root.querySelector('#input-sftp-upload')?.addEventListener('change', e => {
    const h = selectedHost()
    const file = e.target.files?.[0]
    if (h && file) void uploadSftpFile(h.alias, file)
    e.target.value = ''
  })
  root.querySelector('#btn-sftp-preview-copy')?.addEventListener('click', async () => {
    if (!state.sftpPreview?.path) return
    await copyText(state.sftpPreview.path)
    showToast(t('toast.pathCopied', { path: state.sftpPreview.path }))
  })
  root.querySelector('#btn-sftp-preview-download')?.addEventListener('click', () => {
    const h = selectedHost()
    if (h && state.sftpPreview?.path) void downloadSftpFile(h.alias, state.sftpPreview.path)
  })
  root.querySelector('#btn-sftp-preview-close')?.addEventListener('click', () => {
    state.sftpPreview = null
    render()
  })
  root.querySelector('#form-sftp-dialog')?.addEventListener('submit', e => { void submitSftpDialog(e) })
  root.querySelector('#btn-sftp-dialog-cancel')?.addEventListener('click', () => {
    state.sftpDialog = null
    render()
  })
  root.querySelector('#btn-mini-attach')?.addEventListener('click', () => {
    const alias = state.miniData?.host || state.miniData?.status?.host || state.snapshot?.activeAlias
    if (alias) void attachHostContext(alias)
  })
  root.querySelector('#btn-mini-refresh')?.addEventListener('click', async () => {
    const alias = state.miniData?.host || state.miniData?.status?.host || state.snapshot?.activeAlias
    if (!alias) return
    const m = await callAppTool('app_ssh_metrics', { alias })
    if (m) {
      state.miniData = { host: alias, isMetrics: true, status: m }
      render()
    }
  })
  root.querySelector('#btn-mini-metrics')?.addEventListener('click', async () => {
    const alias = state.miniData?.host || state.miniData?.status?.host || state.snapshot?.activeAlias
    if (!alias) return
    const m = await callAppTool('app_ssh_metrics', { alias })
    if (m) {
      state.miniData = { host: alias, isMetrics: true, status: m }
      render()
    }
  })
  root.querySelector('#btn-sftp-up')?.addEventListener('click', () => {
    const h = selectedHost()
    if (!h) return
    const target = state.sftpParent || (state.sftpPath.includes('/') ? (state.sftpPath.replace(/\/+$/, '').slice(0, state.sftpPath.replace(/\/+$/, '').lastIndexOf('/')) || '/') : '..')
    void loadSftp(h.alias, target)
  })
  root.querySelectorAll('[data-sftp-dir]').forEach(row => {
    row.addEventListener('click', e => {
      if (e.target.closest('button')) return
      const h = selectedHost()
      if (!h) return
      const next = joinRemotePath(state.sftpPath, row.dataset.sftpDir)
      void loadSftp(h.alias, next)
    })
  })
  root.querySelectorAll('[data-sftp-file]').forEach(row => {
    row.addEventListener('click', e => {
      if (e.target.closest('button')) return
      const h = selectedHost()
      if (h) void previewSftpFile(h.alias, row.dataset.sftpFile)
    })
  })
  root.querySelectorAll('[data-sftp-preview]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation()
      const h = selectedHost()
      if (h) void previewSftpFile(h.alias, btn.dataset.sftpPreview)
    })
  })
  root.querySelectorAll('[data-sftp-download]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation()
      const h = selectedHost()
      if (h) void downloadSftpFile(h.alias, btn.dataset.sftpDownload)
    })
  })
  root.querySelectorAll('[data-sftp-copy]').forEach(btn => {
    btn.addEventListener('click', async e => {
      e.stopPropagation()
      const p = btn.dataset.sftpCopy
      await copyText(p)
      showToast(t('toast.pathCopied', { path: p }))
    })
  })
  root.querySelectorAll('[data-sftp-rename]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation()
      state.sftpDialog = {
        kind: 'rename',
        targetPath: btn.dataset.sftpRename,
        targetName: btn.dataset.sftpName || '',
        targetKind: 'file',
      }
      render()
      root.querySelector('#input-sftp-dialog-name')?.focus()
    })
  })
  root.querySelectorAll('[data-sftp-delete]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation()
      state.sftpDialog = {
        kind: 'delete',
        targetPath: btn.dataset.sftpDelete,
        targetName: btn.dataset.sftpName || '',
        targetKind: btn.dataset.sftpKind || 'file',
      }
      render()
    })
  })
  root.querySelector('#btn-save-global')?.addEventListener('click', () => {
    const connectionMode = root.querySelector('#global-mode')?.value || 'shared'
    const standbyIdleMin = Number.parseInt(root.querySelector('#global-idle')?.value || '15', 10)
    void saveGlobalSettings({ connectionMode, standbyIdleMin: Number.isNaN(standbyIdleMin) ? 15 : standbyIdleMin })
  })
  root.querySelector('#mig-path')?.addEventListener('input', e => { state.migrationSourcePath = e.target.value })
  root.querySelector('#mig-strategy')?.addEventListener('change', e => { state.migrationStrategy = e.target.value })
  root.querySelector('#mig-vault')?.addEventListener('change', e => { state.migrateVault = e.target.checked })
  root.querySelector('#btn-mig-preview')?.addEventListener('click', () => { void runMigration(true) })
  root.querySelector('#btn-mig-apply')?.addEventListener('click', () => { void runMigration(false) })
  root.querySelector('#form-host-modal')?.addEventListener('submit', e => { void submitHostModal(e) })
  root.querySelector('#btn-host-modal-cancel')?.addEventListener('click', () => { state.hostModal = null; render() })
  root.querySelector('#challenge-cancel')?.addEventListener('click', () => { state.challenge = null; render() })
  root.querySelector('#challenge-trust')?.addEventListener('click', () => { void submitChallenge('trust') })
  root.querySelector('#challenge-submit')?.addEventListener('click', () => {
    const val = root.querySelector('#challenge-secret')?.value || ''
    const save = Boolean(root.querySelector('#challenge-save')?.checked)
    void submitChallenge(val, { save, remember: true })
  })
}

app.ontoolinput = () => render()
app.ontoolresult = result => {
  const sc = result?.structuredContent
  if (sc?.view === 'status') {
    state.mode = 'mini'
    state.miniData = {
      host: sc.host || sc.status?.host || '',
      isMetrics: Boolean(sc.isMetrics),
      status: sc.status || {},
    }
    render()
    return
  }
  if (sc?.view === 'manager' && sc.snapshot) {
    state.mode = 'full'
    state.snapshot = sc.snapshot
    if (sc.initialTab === 'migrate') state.nav = 'migrate'
    else if (sc.initialTab === 'metrics' || sc.initialTab === 'sftp') {
      state.nav = 'hosts'
      state.hostSubTab = sc.initialTab
    }
    if (!state.selectedAlias && sc.snapshot.hosts?.length) {
      state.selectedAlias = sc.snapshot.activeAlias || sc.snapshot.hosts[0].alias
    }
  }
  render()
}
app.onhostcontextchanged = ctx => {
  if (ctx?.theme) setTheme(ctx.theme)
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables)
}

await app.connect()
state.capabilities = app.getHostCapabilities() || {}
const ctx = app.getHostContext()
if (ctx?.theme) setTheme(ctx.theme)
if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables)
setLocale(detectLocale(ctx?.locale))
// Only fetch full manager snapshot if not already rendered as an inline mini card
setTimeout(() => {
  if (state.mode === 'full' && !state.snapshot) {
    void refreshSnapshot()
  }
}, 40)
