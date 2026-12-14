<div align="center">
  <img src="assets/logo.svg" width="72" height="72" alt="AGY SSH Logo" />
  <h1>AGY SSH</h1>
  <p><strong>Antigravity 原生 SSH 主机管理、连接池复用、SFTP 与实时监控插件</strong></p>
  <p>中文 | <a href="./README_EN.md">English</a></p>
  <p>MIT License · Antigravity 2.0 / IDE / <code>agy</code> CLI · Node.js &gt;= 20 · Windows / macOS / Linux</p>
</div>

---

灵感与核心 SSH/SFTP 引擎移植自 [whitejoce/dsh_ssh](https://github.com/whitejoce/dsh_ssh)，基于 Antigravity 官方插件体系（`plugin.json` + Stdio MCP Server + **SEP-1865 MCP App** + `skills/` + `rules/`）实现，**零侵入、不修改客户端文件**，同时支持 Antigravity 2.0、Antigravity IDE 与无头 `agy` CLI。

## 核心特性

- **多视图交互式 UI（MCP App + 中英双语 i18n）**
  - **全屏主机管理台（`global`）与右侧边栏面板（`aux_pane`）**：Tabby 风格左右分栏，支持主机搜索、在线/授权统计、新增/编辑 `~/.ssh/config`（自动备份）、策略配置与语法高亮配置文件预览。
  - **对话内紧凑 Mini 状态卡片（`inline`）**：在对话中查询 `ssh_status` 时展示紧凑 HUD 卡片，一键刷新或通过「附着到对话」将当前主机挂到输入框上下文胶囊中。
  - **Linux 实时监控与 SFTP 浏览**：可视化 CPU / 内存 / 磁盘进度条、1/5/15m 负载、Uptime、网络延迟与自定义指标（支持 5s 自动刷新），内置远程目录浏览。
- **连接池复用与最小权限边界**
  - 提供 `ssh_connect`、`ssh_exec`（支持 `stdin`、大输出自动分页截断）、`ssh_output`、`ssh_upload`、`ssh_download`、`ssh_status` 等 Agent 工具。
  - 默认严格隔离：只有开启 `autoConnect` 的主机允许 Agent 自主连接；密码与 Host Key 交互认证通过 `visibility: ["app"]` 仅 UI 可调工具完成，模型全程不可见。
- **三端系统凭据库（零原生编译依赖）**
  - 支持 Windows Credential Manager（`CredWriteW`）、macOS Keychain（`security -i`）、Linux Secret Service（`secret-tool`），使用独立命名空间 `AGY-SSH/password/v1`。
- **一键从 `dsh_ssh` 迁移**
  - 内置 `ssh_migrate_from_dsh` 工具与 UI「DSH 迁移」页签，自动探测 `~/.ssh/dsh-ssh.json`，支持 `dryRun` 预览、`merge`/`overwrite` 策略、写入前自动备份，并可在本地内存中将 `DSH-SSH/password/v1` 已保存密码直接复制到 `AGY-SSH/password/v1`（全程不暴露明文）。

---

## 快速安装

> 前置要求：本机已安装 **Git** 与 **Node.js >= 20**。

### Windows（PowerShell 一键安装 / 更新）

```powershell
irm https://raw.githubusercontent.com/himwei/agy_ssh/main/install.ps1 | iex
```

或手动执行：

```powershell
git clone --depth 1 https://github.com/himwei/agy_ssh.git "$env:USERPROFILE\.gemini\config\plugins\agy-ssh"
cd "$env:USERPROFILE\.gemini\config\plugins\agy-ssh"; npm ci --omit=dev
```

### macOS / Linux（一键安装 / 更新）

```bash
curl -fsSL https://raw.githubusercontent.com/himwei/agy_ssh/main/install.sh | bash
```

或手动执行：

```bash
git clone --depth 1 https://github.com/himwei/agy_ssh.git ~/.gemini/config/plugins/agy-ssh
cd ~/.gemini/config/plugins/agy-ssh && npm ci --omit=dev
```

> **注意**：Antigravity 插件加载器会跳过符号链接（symlink / junction），请将仓库直接克隆为 `~/.gemini/config/plugins/agy-ssh` 普通目录。安装后无需重启客户端，在左侧边栏点击 **SSH Hosts** 或在右侧边栏点击 **`+` → SSH** 即可使用。

---

## 卸载

- **Windows**：`irm https://raw.githubusercontent.com/himwei/agy_ssh/main/uninstall.ps1 | iex`
- **macOS / Linux**：`curl -fsSL https://raw.githubusercontent.com/himwei/agy_ssh/main/uninstall.sh | bash`

卸载脚本仅删除插件目录，不会修改 `~/.ssh/config` 或系统凭据库中的条目。

---

## 本地开发与构建

```bash
npm install
npm run build:ui   # 使用 esbuild 将 src/ui/ 与 i18n 打包为单文件 dist/app.html
npm test           # 运行迁移与 MCP 协议单元测试
```

### 添加新语言

在 `src/ui/i18n/` 下新增 `<lang>.json` 并在 `src/ui/i18n/index.js` 中注册，然后运行 `npm run build:ui` 即可。

## 致谢与文档

- 架构调研与设计记录：[docs/RESEARCH.md](./docs/RESEARCH.md)
- 上游灵感来源：[whitejoce/dsh_ssh](https://github.com/whitejoce/dsh_ssh)
