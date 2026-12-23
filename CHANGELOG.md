# Changelog

All notable changes to **AGY SSH (`agy-ssh`)** will be documented in this file.

## [Unreleased]

### Added
- **SFTP File Actions & Text Preview**: Added `readTextFile` (256 KiB cap with binary detection), `mkdir`, `renamePath`, `removePath`, and UI wiring for browser upload/download (8 MiB cap), new folder, rename, delete confirmation modal, and copy path.
- **Compact Tri-Gauge Mini HUD**: Upgraded the inline `ssh_status` Mini HUD card with a 3-column horizontal gauge layout for CPU, Memory, and Disk.
- **Copy SSH Command**: Added one-click `ssh <alias>` (or `ssh -F <customConfig> <alias>`) copy buttons in both the Host Manager header and inline Mini HUD.
- **Hardened SFTP Guardrails** ([#1](https://github.com/himwei/agy_ssh/pull/1)): Extracted `src/sftp-file-actions.mjs` with trim-first entry name validation, no-overwrite rename/mkdir checks, root/home protection, server-side `lstat` removal decisions, symlink-safe parent-only path resolution, and 8 dedicated unit tests.
- **Contributor & Agent Docs**: Added root `AGENTS.md`, `CONTRIBUTING.md`, and `CHANGELOG.md`.

## [0.1.0] - 2026-12-14

### Added
- Initial release of **AGY SSH (`agy-ssh`)** native Antigravity plugin (`plugin.json`, `mcp_config.json`, `skills/ssh-assistant/`, `rules/AGENTS.md`).
- Pooled SSH/SFTP engine with 8 model-visible MCP tools (`open_ssh_manager`, `ssh_connect`, `ssh_exec`, `ssh_output`, `ssh_upload`, `ssh_download`, `ssh_status`, `ssh_migrate_from_dsh`) and `visibility: ["app"]` UI-only tools.
- Self-contained SEP-1865 MCP App UI (`dist/app.html`) with Light/Dark theme support, `zh`/`en` i18n, full Host Manager (`global` / `aux_pane`), and inline Mini HUD (`inline`).
- Cross-platform OS credential vault (`AGY-SSH/password/v1`) for Windows Credential Manager, macOS Keychain, and Linux `secret-tool`.
- One-click migration from `dsh_ssh` (`dsh-ssh.json` policy merge/overwrite with automatic backup + in-memory OS vault copy).
- One-line install/uninstall scripts for Windows (`install.ps1` / `uninstall.ps1`) and macOS/Linux (`install.sh` / `uninstall.sh`), MIT `LICENSE`, and bilingual READMEs.
