---
name: ssh-assistant
description: Manage SSH hosts, run remote commands and SFTP transfers, monitor Linux host metrics, and migrate existing dsh_ssh configurations into AGY SSH.
---

# AGY SSH Assistant

Use this skill when the user wants to connect to a remote SSH server, run remote diagnostics or deployments, transfer files via SFTP, inspect Linux metrics, or migrate their `dsh_ssh` setup into Antigravity.

## Core Workflows

### 1. Check Status & Connect
1. Call `ssh_status` (without `host`) to see connected hosts, `autoConnectHosts`, and whether a `dsh-ssh.json` migration source was detected.
2. If the target host is listed in `autoConnectHosts`, call `ssh_connect` with the exact `host` alias.
3. If the target host is not yet authorized for autonomous access or needs first-time Host Key verification / password entry, call `open_ssh_manager` so the user can connect interactively or toggle `Agent Auto` in the UI.

### 2. Remote Execution & Paginated Output
- Call `ssh_exec` with `host`, `command`, and optional `cwd`, `stdin`, or `timeout` (1–600s).
- If output is truncated, read remaining chunks with `ssh_output` using the returned `outputId` (`tail` or `offset` + `limit`).

### 3. SFTP Upload / Download
- Always resolve local workspace paths to **absolute paths** before calling `ssh_upload` or `ssh_download`.
- Set `recursive: true` for directories and `overwrite: true` only when replacement is intended.

### 4. One-Click Migration from `dsh_ssh`
- To preview what will be migrated from `~/.ssh/dsh-ssh.json` (or a custom path) and OS credential vault (`DSH-SSH/password/v1`):
  call `ssh_migrate_from_dsh` with `{ "dryRun": true }`.
- To apply migration (automatically backs up existing `agy-ssh.json`, merges host policies & custom metrics, and copies saved vault passwords directly in-memory without exposing plaintext):
  call `ssh_migrate_from_dsh` with `{ "dryRun": false, "strategy": "merge", "migrateVault": true }`.
- Users in Antigravity IDE / 2.0 can also open `open_ssh_manager` (`tab: "migrate"`) to preview and migrate with one click.
