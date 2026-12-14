# AGENTS.md

Developer and coding-agent guide for contributing to **AGY SSH (`agy-ssh`)**.

> **Note:** This root `AGENTS.md` is for developing and maintaining this repository.
> Runtime rules for agents *using* the installed plugin live in [`rules/AGENTS.md`](./rules/AGENTS.md).

---

## 1. Project Overview

`agy-ssh` is a native Antigravity plugin providing SSH host management, pooled SSH/SFTP execution, Linux host metrics monitoring, an interactive SEP-1865 MCP App UI (`global`, `aux_pane`, and inline `mini` HUD), and one-click migration from `dsh_ssh`.

- **Runtime**: Node.js >= 20, ESM (`"type": "module"`).
- **MCP Server**: Stdio server (`src/server/index.mjs`) registered as `ssh` in `mcp_config.json` (namespaced as `agy-ssh_ssh` in Antigravity).
- **MCP App UI**: Vanilla JS + CSS bundled into a single self-contained HTML file (`dist/app.html`) via `esbuild`.
- **Tests**: Node built-in test runner (`node --test`).

---

## 2. Repository Map

```text
.
├── plugin.json                 # Antigravity plugin manifest (name, displayName, logo, suggestedPrompts)
├── mcp_config.json             # Stdio MCP server entry (`node ${PLUGIN_ROOT}/src/server/index.mjs --data-dir=${PLUGIN_DATA}`)
├── assets/logo.svg             # Plugin sidebar & card icon
├── rules/AGENTS.md             # Runtime rules loaded into Antigravity when the plugin is active
├── skills/ssh-assistant/       # Runtime skill teaching agents how to use agy-ssh tools
├── src/
│   ├── core/                   # Low-level SSH/SFTP transport, config parser, output spooler, runtime
│   ├── engine.mjs              # Per-host SSH session wrapper (exec, metrics, listDir, upload/download)
│   ├── auth.mjs                # SSH authentication challenge/response & host-key verification
│   ├── config.mjs              # `~/.ssh/config` reader/writer with `.agy-ssh-backups`
│   ├── policy.mjs              # `agy-ssh.json` policy persistence (autoConnect, poolMode, notes, metrics)
│   ├── vault.mjs               # OS credential vault (Windows CredMan / macOS Keychain / Linux secret-tool)
│   ├── migrate.mjs             # One-click migration from `dsh_ssh` (`dsh-ssh.json` + in-memory vault copy)
│   ├── server/
│   │   ├── index.mjs           # MCP server, tool schemas, visibility split, `ui://agy-ssh/app.html` resource
│   │   └── pool.mjs            # Connection pool, idle standby timer, UI snapshot & interactive login flow
│   └── ui/
│       ├── app.js              # MCP App frontend (Full Manager + inline Mini HUD)
│       └── i18n/               # `zh.json`, `en.json`, `index.js`
├── scripts/build-ui.mjs        # Bundles `src/ui/app.js` + CSS into `dist/app.html`
├── dist/app.html               # Committed prebuilt UI bundle (required for zero-devDep installs)
├── test/                       # `migrate.test.mjs`, `mcp-server.test.mjs`
├── install.ps1 / uninstall.ps1 # Windows one-line installer/uninstaller
├── install.sh / uninstall.sh   # macOS/Linux one-line installer/uninstaller
└── docs/RESEARCH.md            # Upstream `dsh_ssh` research & design notes
```

---

## 3. Common Commands

```bash
# Install dependencies (including esbuild for UI builds)
npm install

# Rebuild dist/app.html after editing src/ui/* or scripts/build-ui.mjs
npm run build:ui

# Run all unit & MCP integration tests
npm test
```

### Local Antigravity Live Testing

> **Important (Windows):** Antigravity's plugin loader **skips symlinks and directory junctions**. Always install/sync as a real directory copy into `~/.gemini/config/plugins/agy-ssh`.

After making changes:
1. Run `npm run build:ui` (if UI or build script changed) and `npm test`.
2. Sync files to `~/.gemini/config/plugins/agy-ssh` (excluding `.git`, `test`, `docs`, `node_modules`), or re-run `./install.ps1` / `./install.sh`.
3. Refresh the MCP server in Antigravity (Plugins panel or `RefreshMcpServers` for `agy-ssh_ssh`).

---

## 4. Architecture & Key Invariants

### MCP Tools & Visibility
- **Model-visible tools (8)**: `open_ssh_manager`, `ssh_connect`, `ssh_exec`, `ssh_output`, `ssh_upload`, `ssh_download`, `ssh_status`, `ssh_migrate_from_dsh`.
- **App-only tools**: Declared with `_meta.ui.visibility = ["app"]` in `src/server/index.mjs` for UI actions (connect/disconnect, auth challenge submit, policy save, host config save, SFTP `listDir`, metrics refresh, DSH migration). Do **not** expose credential-bearing or UI-only mutations to the LLM.

### MCP App UI Constraints
- Output MUST be a single self-contained HTML file (`dist/app.html`, `< 10 MiB`, MIME `text/html;profile=mcp-app`) compatible with default CSP (`default-src 'none'`). No external CDN fonts, scripts, or stylesheets.
- Do **not** rely on `localStorage` or `ui/resource-teardown` — persist user changes eagerly through app-only tools.
- `global` views do not have `updateModelContext` or `message` capabilities; guard calls to host-context APIs accordingly.
- **View modes**:
  - `open_ssh_manager` → Full Master-Detail manager (`global` / `aux_pane`).
  - `ssh_status` → Compact inline **Mini HUD Card** (`structuredContent.view === "status"`). Keep inline chat renders compact.

### Engine API Contracts (Common Pitfalls)
- **SFTP listing**: Call `engine.listDir(remotePath, signal)` (NOT `listDirectory`). It returns `{ path, parent, truncated, entries: [{ name, kind, size, mtime }] }` where directories have `kind === 'dir'`.
- **Metrics formatting**: `engine.metrics()` returns pre-formatted strings (e.g. `cpu: "1%"`, `memory: "518.2 / 800.1 MiB (65%)"`, `disk: "13.9 / 39.3 GiB (35%)"`, `latency: "105 ms"`). The UI parses numeric percentages via `normalizeMetrics()` / `parseMetricPercent()` in `src/ui/app.js`.
- **Config backups**: `src/config.mjs` writes backups to `.agy-ssh-backups` and skips both `.agy-ssh-backups` and `.dsh-ssh-backups` when scanning `~/.ssh`.

### Internationalization (i18n) & Theming
- Every user-visible UI string MUST be defined in both `src/ui/i18n/zh.json` and `src/ui/i18n/en.json` with identical keys.
- Respect both Light and Dark Antigravity host themes. Use explicit high-contrast `--accent` variables for primary CTA buttons rather than low-contrast host tint tokens.

---

## 5. Security & Boundary Rules

- **Zero secret leakage**: Never log, print to stdout/stderr, return in MCP tool responses, or commit SSH passwords, private keys, passphrases, `~/.ssh/config`, `agy-ssh.json`, or `dsh-ssh.json`.
- **Vault isolation**: AGY SSH stores passwords under `AGY-SSH/password/v1` and reads legacy DSH passwords from `DSH-SSH/password/v1` strictly in-memory during migration (`src/migrate.mjs`, `src/vault.mjs`).
- **Official APIs only**: Stay within Antigravity's official plugin manifest, MCP stdio protocol, and SEP-1865 MCP App specification. Do not patch host binaries or inject DOM/CDP scripts into the Antigravity Electron window.

---

## 6. Contribution & PR Checklist

Before committing or opening a PR:
- [ ] If `src/ui/*` or `scripts/build-ui.mjs` changed, run `npm run build:ui` and commit the updated `dist/app.html`.
- [ ] Run `npm test` and confirm all tests pass.
- [ ] Add or update unit tests in `test/` for new server/migration/pool behavior.
- [ ] Update both `src/ui/i18n/zh.json` and `src/ui/i18n/en.json` for any UI text changes.
- [ ] Keep `README.md` (Chinese) and `README_EN.md` (English) in sync for user-facing changes.
- [ ] Use Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).
