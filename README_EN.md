<div align="center">
  <img src="assets/logo.svg" width="76" height="76" alt="AGY SSH Logo" />
  <h1>AGY SSH</h1>
  <p><strong>Native Antigravity Plugin for SSH Host Management, Pooled Execution, SFTP &amp; Live Metrics</strong></p>
  <p><a href="./README.md">中文</a> | English</p>
  <p>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white" alt="Node.js >= 20" />
    <img src="https://img.shields.io/badge/Antigravity-Plugin%20%2B%20MCP%20App-6366f1" alt="Antigravity Plugin" />
    <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey" alt="Cross Platform" />
  </p>
</div>

---

Inspired by [whitejoce/dsh_ssh](https://github.com/whitejoce/dsh_ssh) and built on the official Antigravity plugin architecture (`plugin.json` + Stdio MCP Server + **SEP-1865 MCP App** + `skills/` + `rules/`). Zero host patching, fully compatible with Antigravity 2.0, Antigravity IDE, and headless `agy` CLI.

## Features

- **Interactive MCP App UI (Light/Dark + i18n)**
  - **Full-page Host Manager (`global`) & Side Pane (`aux_pane`)**: Tabby-style master-detail layout with host search, online/authorized stats, safe `~/.ssh/config` add/edit (auto-backed up to `.agy-ssh-backups`), per-host policies, syntax-highlighted config preview, and one-click **Copy SSH Command** (with automatic `-F` support for custom config paths).
  - **Compact Inline Mini HUD (`inline`)**: Calling `ssh_status` in chat renders a sleek tri-gauge (CPU / Memory / Disk) status card with quick refresh, copy SSH command, and **Use in Chat** (`updateModelContext`).
  - **Live Linux Metrics**: Visual CPU / Memory / Disk gauges, 1/5/15m load average, uptime, latency, and custom metrics (with 5s auto-refresh).
  - **Hardened SFTP File Manager**: Directory browsing, **read-only text preview** (256 KiB cap, binary detection), browser upload/download (8 MiB cap), new folder, rename, delete (confirmation modal), and copy path — protected by server-side path traversal validation, no-overwrite rename guards, root/home protection, and symlink-safe `lstat` resolution.
- **Connection Pool & Least-Privilege Security**
  - Exposes 8 model-visible MCP tools (see below) with pooled connections, `stdin` piping, and paginated large-output truncation.
  - Only hosts explicitly marked `autoConnect: true` allow autonomous agent connections. Interactive host-key verification, password prompts, and UI SFTP actions run strictly over `visibility: ["app"]` tools, hidden from the model.
- **Cross-Platform OS Credential Vault**
  - Supports Windows Credential Manager, macOS Keychain, and Linux Secret Service (`secret-tool`) under an isolated `AGY-SSH/password/v1` namespace — zero native C++ addons.
- **One-Click Migration from `dsh_ssh`**
  - Built-in `ssh_migrate_from_dsh` tool and UI **DSH Migrate** tab auto-discover `~/.ssh/dsh-ssh.json`, support `dryRun` preview, `merge`/`overwrite` conflict modes, automatic backups, and in-memory vault credential copy from `DSH-SSH/password/v1` → `AGY-SSH/password/v1` without ever exposing plaintext secrets.

---

## MCP Tools Overview

| Tool | Description |
| :--- | :--- |
| `open_ssh_manager` | Open the interactive SSH Manager (`global` full-page or `aux_pane` side pane) |
| `ssh_connect` | Connect to an `autoConnect`-authorized host using the connection pool |
| `ssh_exec` | Run non-interactive commands on a connected host (`stdin`, `cwd`, paginated output) |
| `ssh_output` | Read truncated `ssh_exec` output by `offset`/`limit` or `tail` |
| `ssh_upload` | Upload a local file (absolute path) to a remote host via SFTP |
| `ssh_download` | Download a remote file to a local absolute path via SFTP |
| `ssh_status` | Inspect connection status, authorized hosts, or live Linux metrics (renders Mini HUD) |
| `ssh_migrate_from_dsh` | Preview or apply one-click migration from `dsh_ssh` policy & OS vault |

> UI-only actions (interactive auth, policy/config saves, SFTP preview/upload/download/mkdir/rename/remove) are declared with `visibility: ["app"]` and are never exposed to the LLM.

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

Uninstalling only removes the plugin directory and never touches `~/.ssh/config` or OS vault entries.

---

## Development & Contributing

```bash
npm install
npm run build:ui   # Bundle src/ui/ and i18n locales into single-file dist/app.html
npm test           # Run migration, SFTP guard, and MCP protocol tests
```

Contributions are welcome! See:
- Contributor Guide: [CONTRIBUTING.md](./CONTRIBUTING.md)
- AI Coding Agent Guide: [AGENTS.md](./AGENTS.md)
- Changelog: [CHANGELOG.md](./CHANGELOG.md)
- Architecture & Research Notes: [docs/RESEARCH.md](./docs/RESEARCH.md)

## License

[MIT License](./LICENSE) — inspired by [whitejoce/dsh_ssh](https://github.com/whitejoce/dsh_ssh).
