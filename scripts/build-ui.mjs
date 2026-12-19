import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as esbuild from 'esbuild'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const distDir = path.join(root, 'dist')
fs.mkdirSync(distDir, { recursive: true })

const built = await esbuild.build({
  entryPoints: [path.join(root, 'src', 'ui', 'app.js')],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  minify: true,
  write: false,
})

const js = built.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>')

const css = `
  :root {
    --bg: var(--color-background-primary, #ffffff);
    --bg-sub: var(--color-background-secondary, #f7f8fa);
    --bg-elev: var(--color-background-tertiary, #eef1f6);
    --fg: var(--color-text-primary, #181c24);
    --fg-muted: var(--color-text-secondary, #5f697a);
    --border: var(--color-border-primary, #e2e6ee);
    --accent: #2563eb;
    --accent-hover: #1d4ed8;
    --accent-soft: rgba(37, 99, 235, 0.11);
    --ok: #16a34a;
    --ok-soft: rgba(22, 163, 74, 0.12);
    --warn: #d97706;
    --warn-soft: rgba(217, 119, 6, 0.14);
    --danger: #dc2626;
    --danger-soft: rgba(220, 38, 38, 0.12);
    --radius: 10px;
    --radius-sm: 7px;
  }
  :root[data-theme="dark"] {
    --bg: var(--color-background-primary, #14171d);
    --bg-sub: var(--color-background-secondary, #1b2029);
    --bg-elev: var(--color-background-tertiary, #242b37);
    --fg: var(--color-text-primary, #eef2f8);
    --fg-muted: var(--color-text-secondary, #9aa4b5);
    --border: var(--color-border-primary, #2c3442);
    --accent: #3b82f6;
    --accent-hover: #60a5fa;
    --accent-soft: rgba(59, 130, 246, 0.18);
    --ok: #22c55e;
    --ok-soft: rgba(34, 197, 94, 0.16);
    --warn: #f59e0b;
    --warn-soft: rgba(245, 158, 11, 0.16);
    --danger: #ef4444;
    --danger-soft: rgba(239, 68, 68, 0.16);
  }
  * { box-sizing: border-box; }
  html, body { height: 100%; margin: 0; }
  body {
    background: var(--bg);
    color: var(--fg);
    font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
    font-size: 13px;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
  }
  code, pre { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  h2, h3, h4 { margin: 0; font-weight: 600; letter-spacing: -0.01em; }
  h2 { font-size: 17px; }
  h3 { font-size: 15px; }
  h4 { font-size: 13px; color: var(--fg); margin-bottom: 10px; }
  p { margin: 4px 0; }

  .shell { display: flex; flex-direction: column; min-height: 100vh; }
  .topbar {
    position: sticky; top: 0; z-index: 10;
    display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    padding: 10px 16px;
    background: var(--bg);
    border-bottom: 1px solid var(--border);
  }
  .brand { display: flex; align-items: center; gap: 8px; }
  .brand-icon {
    display: inline-flex; align-items: center; justify-content: center;
    width: 28px; height: 28px; border-radius: 8px;
    background: var(--accent-soft); color: var(--accent);
  }
  .segmented {
    display: inline-flex; padding: 3px; border-radius: 9px;
    background: var(--bg-sub); border: 1px solid var(--border);
  }
  .seg-btn {
    border: none; background: transparent; color: var(--fg-muted);
    padding: 5px 12px; border-radius: 6px; cursor: pointer; font-size: 12.5px; font-weight: 500;
    transition: background .15s, color .15s;
  }
  .seg-btn:hover { color: var(--fg); }
  .seg-btn.active {
    background: var(--bg); color: var(--fg); font-weight: 600;
    box-shadow: 0 1px 2px rgba(0,0,0,0.08);
  }
  .top-actions { display: flex; align-items: center; gap: 8px; }
  .lang-switch {
    display: inline-flex; padding: 2px; border-radius: 7px;
    background: var(--bg-sub); border: 1px solid var(--border);
  }
  .lang-btn {
    border: none; background: transparent; color: var(--fg-muted);
    padding: 3px 7px; border-radius: 5px; cursor: pointer; font-size: 11.5px; font-weight: 500;
  }
  .lang-btn.active { background: var(--bg); color: var(--fg); font-weight: 600; }

  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
    border: 1px solid var(--border); background: var(--bg); color: var(--fg);
    padding: 6px 12px; border-radius: var(--radius-sm); cursor: pointer;
    font-size: 12.5px; font-weight: 500; transition: background .15s, border-color .15s, opacity .15s;
  }
  .btn:hover:not(:disabled) { background: var(--bg-sub); }
  .btn:disabled { opacity: 0.55; cursor: not-allowed; }
  .btn.sm { padding: 4px 10px; font-size: 12px; }
  .btn.icon-only { padding: 5px 7px; }
  .btn.primary {
    background: var(--accent); color: #ffffff; border-color: var(--accent);
  }
  .btn.primary:hover:not(:disabled) { background: var(--accent-hover); border-color: var(--accent-hover); }
  .btn.danger {
    background: var(--danger-soft); color: var(--danger); border-color: transparent;
  }
  .btn.danger:hover:not(:disabled) { background: var(--danger); color: #ffffff; }

  .main { flex: 1; padding: 14px 16px; }
  .split-layout {
    display: grid; grid-template-columns: 290px minmax(0, 1fr); gap: 16px;
    align-items: start; max-width: 1280px; margin: 0 auto;
  }
  @media (max-width: 740px) {
    .split-layout { grid-template-columns: 1fr; }
  }
  .single-col { max-width: 900px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }

  .sidebar {
    background: var(--bg-sub); border: 1px solid var(--border); border-radius: var(--radius);
    padding: 12px; display: flex; flex-direction: column; gap: 10px;
  }
  .stats-strip { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
  .stat-pill {
    background: var(--bg); border: 1px solid var(--border); border-radius: 8px;
    padding: 6px 8px; text-align: center;
  }
  .stat-pill strong { display: block; font-size: 15px; line-height: 1.2; }
  .stat-pill span { font-size: 11px; color: var(--fg-muted); }
  .stat-pill.ok strong { color: var(--ok); }
  .stat-pill.info strong { color: var(--accent); }

  .search-box {
    display: flex; align-items: center; gap: 7px;
    background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius-sm);
    padding: 0 9px; color: var(--fg-muted);
  }
  .search-box input {
    border: none; background: transparent; color: var(--fg); width: 100%;
    padding: 7px 0; font-size: 12.5px; outline: none;
  }

  .host-items { display: flex; flex-direction: column; gap: 6px; max-height: calc(100vh - 230px); overflow-y: auto; }
  .host-item {
    width: 100%; text-align: left; cursor: pointer;
    background: var(--bg); border: 1px solid var(--border); border-radius: 8px;
    padding: 9px 10px; color: var(--fg); transition: border-color .15s, box-shadow .15s;
  }
  .host-item:hover { border-color: var(--accent); }
  .host-item.selected {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px var(--accent-soft);
  }
  .host-item-top { display: flex; align-items: center; gap: 6px; }
  .host-alias { font-weight: 600; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .host-item-sub { margin-top: 3px; font-family: ui-monospace, monospace; font-size: 11.5px; color: var(--fg-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .host-item-note { margin-top: 4px; font-size: 11.5px; color: var(--fg-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mini-icon { display: inline-flex; color: var(--ok); }

  .dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; display: inline-block; }
  .dot.lg { width: 10px; height: 10px; }
  .dot.on { background: var(--ok); box-shadow: 0 0 0 3px var(--ok-soft); }
  .dot.off { background: var(--fg-muted); opacity: 0.45; }

  .tag {
    display: inline-flex; align-items: center; gap: 5px;
    font-size: 11px; font-weight: 500; padding: 2px 7px; border-radius: 999px;
    background: var(--bg-elev); color: var(--fg-muted); white-space: nowrap;
  }
  .tag.ok { background: var(--ok-soft); color: var(--ok); }
  .tag.info { background: var(--accent-soft); color: var(--accent); margin-left: auto; }

  .detail-pane {
    background: var(--bg); border: 1px solid var(--border); border-radius: var(--radius);
    overflow: hidden;
  }
  .detail-header {
    display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
    padding: 14px 16px; background: var(--bg-sub); border-bottom: 1px solid var(--border);
  }
  .detail-title-row { display: flex; align-items: center; gap: 8px; }
  .detail-endpoint { margin-top: 3px; font-family: ui-monospace, monospace; font-size: 12px; color: var(--fg-muted); }
  .detail-actions { display: flex; align-items: center; gap: 8px; }

  .subtabs {
    display: flex; gap: 4px; padding: 0 14px;
    border-bottom: 1px solid var(--border); background: var(--bg);
    overflow-x: auto;
  }
  .subtab {
    border: none; background: transparent; color: var(--fg-muted); cursor: pointer;
    padding: 9px 12px; font-size: 12.5px; font-weight: 500; white-space: nowrap;
    border-bottom: 2px solid transparent; margin-bottom: -1px;
  }
  .subtab:hover { color: var(--fg); }
  .subtab.active { color: var(--accent); border-bottom-color: var(--accent); font-weight: 600; }
  .subtab-body { padding: 16px; }

  .panel-section {
    background: var(--bg-sub); border: 1px solid var(--border); border-radius: var(--radius);
    padding: 14px 16px; margin-bottom: 12px;
  }
  .panel-section:last-child { margin-bottom: 0; }
  .section-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
  .section-head h4 { margin: 0; }

  .kv-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; }
  .kv { background: var(--bg); border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; }
  .kv .k { display: block; font-size: 11px; color: var(--fg-muted); margin-bottom: 2px; }
  .kv .v { font-size: 12.5px; word-break: break-all; }
  .text-ok { color: var(--ok); font-weight: 500; }

  .switch-row {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    background: var(--bg); border: 1px solid var(--border); border-radius: 8px;
    padding: 10px 12px; cursor: pointer; margin-bottom: 12px;
  }
  .switch-title { font-weight: 500; font-size: 13px; }
  .switch-desc { font-size: 11.5px; color: var(--fg-muted); margin-top: 2px; }
  .switch-input { width: 16px; height: 16px; accent-color: var(--accent); cursor: pointer; flex-shrink: 0; }

  .form-2col { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
  .field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--fg-muted); }
  .field input, .field select, .toolbar input, .modal input[type="password"] {
    width: 100%; padding: 7px 10px; border-radius: var(--radius-sm);
    border: 1px solid var(--border); background: var(--bg); color: var(--fg); font-size: 12.5px;
  }
  .field input:focus, .field select:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); }
  .form-footer { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }

  .toolbar { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
  .flex-1 { flex: 1; min-width: 140px; }
  .ml-auto { margin-left: auto; font-size: 11.5px; }
  .toggle { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; cursor: pointer; }

  .hud-card {
    background: var(--bg-sub); border: 1px solid var(--border); border-radius: var(--radius);
    padding: 14px 16px;
  }
  .hud-meta { display: flex; align-items: baseline; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
  .gauge-list { display: flex; flex-direction: column; gap: 10px; }
  .gauge-row { display: flex; justify-content: space-between; font-size: 12.5px; margin-bottom: 4px; }
  .gauge-row em { font-style: normal; font-size: 11.5px; margin-left: 6px; }
  .gauge-track { height: 7px; border-radius: 999px; background: var(--bg-elev); overflow: hidden; }
  .gauge-fill { height: 100%; border-radius: 999px; transition: width .3s ease; }
  .gauge-fill.ok { background: var(--ok); }
  .gauge-fill.warn { background: var(--warn); }
  .gauge-fill.danger { background: var(--danger); }

  .stat-chips { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; margin-top: 14px; }
  .chip { background: var(--bg); border: 1px solid var(--border); border-radius: 8px; padding: 7px 10px; }
  .chip .k { display: block; font-size: 11px; color: var(--fg-muted); }
  .chip .v { font-size: 12.5px; font-weight: 600; font-family: ui-monospace, monospace; }

  .table-wrap { border: 1px solid var(--border); border-radius: 8px; overflow: hidden; }
  .data-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  .data-table th {
    text-align: left; padding: 8px 10px; background: var(--bg-sub);
    border-bottom: 1px solid var(--border); color: var(--fg-muted); font-weight: 600; font-size: 11.5px;
  }
  .data-table td { padding: 7px 10px; border-bottom: 1px solid var(--border); }
  .data-table tr:last-child td { border-bottom: none; }
  .data-table tr.clickable { cursor: pointer; }
  .data-table tr.clickable:hover td { background: var(--bg-sub); }
  .file-cell { display: flex; align-items: center; gap: 7px; }
  .right { text-align: right !important; }
  .sftp-row-acts { display: inline-flex; align-items: center; justify-content: flex-end; gap: 4px; white-space: nowrap; }
  .btn.xs { padding: 3px 6px; font-size: 11px; border-radius: 5px; }
  .btn.xs.icon-only { padding: 4px; }
  .sftp-preview {
    margin-top: 12px; border: 1px solid var(--border); border-radius: var(--radius);
    overflow: hidden; background: var(--bg-sub);
  }
  .sftp-preview-head {
    display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
    padding: 8px 12px; border-bottom: 1px solid var(--border); font-size: 12px;
  }
  .sftp-preview-path {
    font-family: ui-monospace, monospace; font-size: 11.5px; font-weight: 600;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; min-width: 0;
  }
  .sftp-preview-body {
    margin: 0; padding: 12px; max-height: 360px; overflow: auto;
    background: var(--bg); font-size: 12px; line-height: 1.5; white-space: pre;
  }

  .code-viewer {
    margin: 0; padding: 12px; border-radius: 8px; overflow: auto; max-height: 420px;
    background: var(--bg); border: 1px solid var(--border);
    font-size: 12px; line-height: 1.55; white-space: pre;
  }
  .hl-comment { color: var(--fg-muted); font-style: italic; }
  .hl-host { color: var(--accent); font-weight: 700; }
  .hl-alias { color: var(--ok); font-weight: 600; }
  .hl-key { color: var(--accent); }
  .hl-val { color: var(--fg); }

  .migrate-hero { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .steps-row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
  .step-pill {
    font-size: 11.5px; padding: 4px 10px; border-radius: 999px;
    background: var(--bg); border: 1px solid var(--border); color: var(--fg-muted);
  }
  .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; }
  .kpi {
    background: var(--bg); border: 1px solid var(--border); border-radius: 8px;
    padding: 10px 12px; text-align: center;
  }
  .kpi strong { display: block; font-size: 20px; color: var(--accent); }
  .kpi span { font-size: 11.5px; color: var(--fg-muted); }
  .raw-details { margin-top: 12px; }
  .raw-details summary { cursor: pointer; font-size: 12px; color: var(--fg-muted); margin-bottom: 8px; }

  .banner { padding: 8px 16px; font-size: 12.5px; font-weight: 500; }
  .banner.error { background: var(--danger-soft); color: var(--danger); }
  .banner.ok { background: var(--ok-soft); color: var(--ok); }
  .banner.warn { background: var(--warn-soft); color: var(--warn); }
  .muted { color: var(--fg-muted); }
  .empty-card {
    padding: 36px 20px; text-align: center; color: var(--fg-muted);
    background: var(--bg-sub); border: 1px dashed var(--border); border-radius: var(--radius);
  }
  .empty-inline { padding: 16px 8px; text-align: center; color: var(--fg-muted); font-size: 12px; }

  .modal-backdrop {
    position: fixed; inset: 0; z-index: 50; background: rgba(0, 0, 0, 0.5);
    display: flex; align-items: center; justify-content: center; padding: 16px;
  }
  .modal {
    width: 100%; max-width: 480px; padding: 18px; border-radius: 12px;
    background: var(--bg); border: 1px solid var(--border);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.24);
  }
  .modal h3 { margin-bottom: 12px; }

  .mini-wrap { padding: 8px; }
  .mini-hud {
    background: var(--bg-sub); border: 1px solid var(--border); border-radius: var(--radius);
    padding: 10px 12px; display: flex; flex-direction: column; gap: 8px;
  }
  .mini-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .mini-title { display: flex; align-items: center; gap: 7px; min-width: 0; }
  .mini-os { font-size: 11.5px; color: var(--fg-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 280px; }
  .mini-actions { display: flex; align-items: center; gap: 6px; }
  .tri-gauges { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
  .tri-g { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .tri-top { display: flex; align-items: baseline; justify-content: space-between; gap: 4px; font-size: 11.5px; font-variant-numeric: tabular-nums; }
  .tri-top span { color: var(--fg-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tri-top strong { font-weight: 600; }
  .tri-sub { font-size: 10.5px; color: var(--fg-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tri-track { height: 4px; border-radius: 999px; background: var(--bg-elev); overflow: hidden; }
  @media (max-width: 520px) { .tri-gauges { grid-template-columns: 1fr; } }
  .mini-gauges { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }
  .mini-g .gauge-row { font-size: 11.5px; margin-bottom: 3px; }
  .mini-foot {
    display: flex; align-items: center; gap: 14px; flex-wrap: wrap;
    padding-top: 6px; border-top: 1px solid var(--border);
    font-size: 11.5px; color: var(--fg-muted);
  }
  .mini-foot strong { color: var(--fg); font-family: ui-monospace, monospace; font-weight: 600; }
`

const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>AGY SSH</title>
  <style>${css}</style>
</head>
<body>
  <div id="app"></div>
  <script type="module">${js}</script>
</body>
</html>
`

const outFile = path.join(distDir, 'app.html')
fs.writeFileSync(outFile, html, 'utf8')
console.log(`Built ${outFile} (${Buffer.byteLength(html, 'utf8')} bytes)`)
