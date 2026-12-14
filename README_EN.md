<div align="center">
  <img src="assets/logo.svg" width="72" height="72" alt="AGY SSH Logo" />
  <h1>AGY SSH</h1>
  <p><strong>Native Antigravity Plugin for SSH Host Management, Pooled Execution, SFTP &amp; Live Metrics</strong></p>
  <p><a href="./README.md">中文</a> | English</p>
  <p>MIT License · Antigravity 2.0 / IDE / <code>agy</code> CLI · Node.js &gt;= 20 · Windows / macOS / Linux</p>
</div>

---

Inspired by [whitejoce/dsh_ssh](https://github.com/whitejoce/dsh_ssh) and built on the official Antigravity plugin architecture (`plugin.json` + Stdio MCP Server + **SEP-1865 MCP App** + `skills/` + `rules/`). Zero host patching, fully compatible with Antigravity 2.0, Antigravity IDE, and headless `agy` CLI.

## Features

- **Interactive MCP App UI (Light/Dark + i18n)**
  - **Full-page Host Manager (`global`) & Side Pane (`aux_pane`)**: Tabby-style master-detail layout with host search, online/authorized stats, safe `~/.ssh/config` add/edit (with automatic backups), per-host policies, and syntax-highlighted config preview.
  - **Compact Inline Mini HUD (`inline`)**: Calling `ssh_status` in chat renders a sleek mini status card with progress bars and a one-click **Use in Chat** button (`updateModelContext`).
  - **Live Linux Metrics & SFTP Browser**: Visual CPU / Memory / Disk gauges, load average, uptime, latency, custom metrics (with 5s auto-refresh), and interactive SFTP directory browsing.
- **Connection Pool & Least-Privilege Security**
  - Exposes `ssh_connect`, `ssh_exec` (with `stdin` and paginated output truncation), `ssh_output`, `ssh_upload`, `ssh_download`, and `ssh_status`.
  - Only hosts explicitly marked `autoConnect: true` allow autonomous agent connections. Interactive host-key verification and password prompts run strictly over `visibility: ["app"]` tools, hidden from the model.
- **Cross-Platform OS Credential Vault**
  - Supports Windows Credential Manager, macOS Keychain, and Linux Secret Service (`secret-tool`) under an isolated `AGY-SSH/password/v1` namespace — zero native C++ addons.
- **One-Click Migration from `dsh_ssh`**
  - Built-in `ssh_migrate_from_dsh` tool and UI **DSH Migrate** tab auto-discover `~/.ssh/dsh-ssh.json`, support `dryRun` preview, `merge`/`overwrite` conflict modes, automatic backups, and in-memory vault credential copy from `DSH-SSH/password/v1` → `AGY-SSH/password/v1` without ever exposing plaintext secrets.

---

## Quick Install

> Prerequisites: **Git** and **Node.js >= 20**.

### Windows (PowerShell)

```powershell
irm https://raw.githubusercontent.com/himwei/agy_ssh/main/install.ps1 | iex
```

Or manually:

```powershell
git clone --depth 1 https://github.com/himwei/agy_ssh.git "$env:USERPROFILE\.gemini\config\plugins\agy-ssh"
cd "$env:USERPROFILE\.gemini\config\plugins\agy-ssh"; npm ci --omit=dev
```

### macOS / Linux

```bash
curl -fsSL https://raw.githubusercontent.com/himwei/agy_ssh/main/install.sh | bash
```

Or manually:

```bash
git clone --depth 1 https://github.com/himwei/agy_ssh.git ~/.gemini/config/plugins/agy-ssh
cd ~/.gemini/config/plugins/agy-ssh && npm ci --omit=dev
```

> **Note**: Antigravity skips symlinks/junctions during plugin discovery — clone directly into `~/.gemini/config/plugins/agy-ssh`. Once installed, open **SSH Hosts** in the left sidebar or **`+` → SSH** in the side pane.

---

## Uninstall

- **Windows**: `irm https://raw.githubusercontent.com/himwei/agy_ssh/main/uninstall.ps1 | iex`
- **macOS / Linux**: `curl -fsSL https://raw.githubusercontent.com/himwei/agy_ssh/main/uninstall.sh | bash`

---

## Development

```bash
npm install
npm run build:ui   # Bundle src/ui/ and i18n locales into single-file dist/app.html
npm test           # Run migration and MCP protocol tests
```
