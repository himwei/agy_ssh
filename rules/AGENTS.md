# AGY SSH Rules

- Before running remote commands, check `ssh_status` to verify whether a host is already connected or available under `autoConnectHosts`.
- Never run interactive prompts (e.g., `vim`, `top`, `ssh`, `sudo` waiting for TTY password) inside `ssh_exec`. Use non-interactive flags or pass multi-line scripts via `stdin`.
- When `ssh_exec` output is truncated and returns an `outputId`, use `ssh_output` with `offset`/`limit` or `tail` instead of re-running the remote command.
- Always pass **absolute local paths** to `ssh_upload` and `ssh_download`.
- Confirm with the user before executing destructive remote commands (`rm -rf`, database drops, service restarts in production) or overwriting existing files.
- When migrating from `dsh_ssh`, prefer running `ssh_migrate_from_dsh` with `dryRun: true` first if the user wants to preview changes, then apply with `dryRun: false`. Never ask the user to paste SSH passwords into chat.
