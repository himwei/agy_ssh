# plugin_ssh_agy

将 DeepSeek Harness (DSH) 原生 SSH 插件（`github:whitejoce/dsh_ssh`）移植为 **Antigravity (`agy`) 插件** 的调研与工程起步仓库。

## 目标形态

基于 Antigravity 原生插件体系（`plugin.json` + `mcp_config.json` + MCP App + `skills/` + `rules/`）：

- **Core + MCP Server（Node.js + `ssh2`）**：复用 `dsh_ssh` 的纯 ESM SSH/SFTP 核心能力，暴露 `ssh_connect`、`ssh_exec`、`ssh_output`、`ssh_upload`、`ssh_download`、`ssh_status` 等工具，**同时支持 `agy` CLI、Antigravity IDE 与 Antigravity 2.0 桌面端**。
- **MCP App UI（SEP-1865 + `com.google.antigravity/ui`）**：在 Antigravity IDE / 2.0 中提供单文件 HTML 交互界面，覆盖左侧边栏全屏管理台（`global`）、右侧边栏面板（`aux_pane`）与对话内卡片（`inline`）。
- **Skills & Rules**：引导 Agent 遵循会话授权边界、非阻塞命令执行与 `ssh_output` 分页读取规范。

## 仓库文档

- [docs/RESEARCH.md](./docs/RESEARCH.md)：`dsh_ssh` 源码结构调研、Antigravity 插件/MCP App 能力映射、CLI 与 IDE 差异边界，以及给后续开发（Neon）的分阶段实施建议。

## 参考基准

- 上游插件本地已安装版本：`@local/dsh-ssh@0.4.0`（来源 `github:whitejoce/dsh_ssh`）
- Antigravity 规范参考：
  - `agy-customizations`（Plugins / MCP Servers / Hooks）
  - `plugin`（Bundle 打包与 `plugin.json` 规范）
  - `mcp-app-development`（SEP-1865 MCP Apps、CSP、Entrypoints 与生命周期规范）
