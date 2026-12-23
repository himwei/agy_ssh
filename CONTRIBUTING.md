# Contributing to AGY SSH

Thank you for your interest in contributing to **AGY SSH (`agy-ssh`)**!

If you are using an AI coding agent (Antigravity, Claude Code, Codex, Cursor, etc.), please also review [`AGENTS.md`](./AGENTS.md) for architecture invariants and common pitfalls.

## Getting Started

- **Prerequisites**: Node.js `>= 20`, Git.
- **Clone & install**:
  ```bash
  git clone https://github.com/himwei/agy_ssh.git
  cd agy_ssh
  npm install
  ```

## Common Commands

```bash
# Rebuild dist/app.html after modifying src/ui/* or scripts/build-ui.mjs
npm run build:ui

# Run all unit & MCP integration tests
npm test
```

## Live Testing in Antigravity

> **Important (Windows):** Antigravity skips symlinks and directory junctions during plugin discovery. Always sync as a real directory copy to `~/.gemini/config/plugins/agy-ssh`.

1. Run `npm run build:ui` (if UI changed) and `npm test`.
2. Sync the repository to `~/.gemini/config/plugins/agy-ssh` (excluding `.git`, `test`, `docs`, `node_modules`).
3. Refresh the `agy-ssh_ssh` MCP server from the Antigravity Plugins panel.

## Pull Request Checklist

- [ ] **UI bundle**: If `src/ui/*` or `scripts/build-ui.mjs` changed, rebuild and commit `dist/app.html`.
- [ ] **i18n parity**: Keep `src/ui/i18n/zh.json` and `src/ui/i18n/en.json` keys 100% identical (verified by `npm test`).
- [ ] **Tests**: Add or update unit tests in `test/` and verify `npm test` passes.
- [ ] **Security**: Never expose credentials, secrets, or UI-only mutations to model-visible MCP tools; never commit personal `~/.ssh/config` or policy files.
- [ ] **Docs**: Keep `README.md` (zh) and `README_EN.md` (en) in sync for user-facing changes.
- [ ] **Commits**: Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).
