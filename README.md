<div align="center">
  <img src="assets/logo.svg" width="76" height="76" alt="AGY SSH Logo" />
  <h1>AGY SSH</h1>
  <p><strong>Antigravity 原生 SSH 主机管理、连接池复用、SFTP 文件管理与实时监控插件</strong></p>
  <p>中文 | <a href="./README_EN.md">English</a></p>
  <p>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white" alt="Node.js >= 20" />
    <img src="https://img.shields.io/badge/Antigravity-Plugin%20%2B%20MCP%20App-6366f1" alt="Antigravity Plugin" />
    <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey" alt="Cross Platform" />
  </p>
</div>

---

灵感与核心 SSH/SFTP 引擎移植自 [whitejoce/dsh_ssh](https://github.com/whitejoce/dsh_ssh)，基于 Antigravity 官方插件体系（`plugin.json` + Stdio MCP Server + **SEP-1865 MCP App** + `skills/` + `rules/`）实现，**零侵入、不修改客户端文件**，同时支持 Antigravity 2.0、Antigravity IDE 与无头 `agy` CLI。

## 核心特性

- **多视图交互式 UI（MCP App + 明暗主题 + 中英双语 i18n）**
  - **全屏主机管理台（`global`）与右侧边栏面板（`aux_pane`）**：Tabby 风格左右分栏，支持主机搜索、在线/授权统计、安全新增/编辑 `~/.ssh/config`（自动备份至 `.agy-ssh-backups`）、策略配置、语法高亮配置预览，以及一键复制 `ssh` 连接命令（自动适配自定义 `-F` 配置路径）。
  - **对话内紧凑 Mini HUD 卡片（`inline`）**：在对话中查询 `ssh_status` 时展示紧凑三联进度条（CPU / 内存 / 磁盘）状态卡片，支持一键刷新、复制 SSH 命令及「附着到对话」（`updateModelContext`）。
  - **Linux 实时监控**：可视化 CPU / 内存 / 磁盘使用率、1/5/15m 负载、Uptime、网络延迟与自定义指标（支持 5s 自动刷新）。
  - **SFTP 远程文件管理器**：支持目录浏览、**只读文本预览**（256 KiB 上限，自动拦截二进制文件）、文件上传/下载（单文件 8 MiB 上限）、新建文件夹、重命名、删除（二次确认弹窗）、复制路径；内置路径遍历防护、防覆盖检查、根目录/家目录保护及软链接安全处理（服务端 `lstat` 决策）。
- **连接池复用与最小权限边界**
  - 提供 8 个模型可见 MCP 工具（见下表），支持会话级连接复用、`stdin` 管道输入与大输出自动分页截断。
  - 默认严格隔离：只有开启 `autoConnect` 的主机允许 Agent 自主连接；密码认证、Host Key 校验及所有 UI 侧 SFTP 操作均通过 `visibility: ["app"]` 仅 UI 可调工具执行，模型全程不可见。
- **三端系统凭据库（零原生编译依赖）**
  - 支持 Windows Credential Manager（`CredWriteW`）、macOS Keychain（`security -i`）、Linux Secret Service（`secret-tool`），使用独立命名空间 `AGY-SSH/password/v1`。
- **一键从 `dsh_ssh` 迁移**
  - 内置 `ssh_migrate_from_dsh` 工具与 UI「DSH 迁移」页签，自动探测 `~/.ssh/dsh-ssh.json`，支持 `dryRun` 预览、`merge`/`overwrite` 策略、写入前自动备份，并可在本地内存中将 `DSH-SSH/password/v1` 已保存密码直接复制到 `AGY-SSH/password/v1`（全程不暴露明文）。

---

## MCP 工具一览

| 工具名 | 说明 |
| :--- | :--- |
| `open_ssh_manager` | 打开交互式主机管理界面（全屏 `global` / 侧边栏 `aux_pane`） |
| `ssh_connect` | 连接已授权 `autoConnect` 的主机并复用连接池 |
| `ssh_exec` | 在已连接主机上执行非交互命令（支持 `stdin`、工作目录、大输出分页） |
| `ssh_output` | 按 `offset`/`limit` 或 `tail` 分页读取被截断的 `ssh_exec` 输出 |
| `ssh_upload` | 通过 SFTP 将本机绝对路径文件上传到远程主机 |
| `ssh_download` | 通过 SFTP 将远程文件下载到本机绝对路径 |
| `ssh_status` | 查询连接状态、已授权主机或实时 Linux 资源指标（对话内渲染 Mini HUD） |
| `ssh_migrate_from_dsh` | 预览或一键迁移 `dsh_ssh` 策略配置与系统凭据库 |

> UI 内部操作（交互认证、策略/配置保存、SFTP 预览/上传/下载/新建/重命名/删除等）全部标记为 `visibility: ["app"]`，不会暴露给模型。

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

> **注意**：Antigravity 插件加载器会跳过符号链接（symlink / junction），请将仓库直接克隆为 `~/.gemini/config/plugins/agy-ssh` 普通目录。安装后在左侧边栏点击 **SSH Hosts** 或在右侧边栏点击 **`+` → SSH** 即可使用。

---

## 卸载

- **Windows**：`irm https://raw.githubusercontent.com/himwei/agy_ssh/main/uninstall.ps1 | iex`
- **macOS / Linux**：`curl -fsSL https://raw.githubusercontent.com/himwei/agy_ssh/main/uninstall.sh | bash`

卸载脚本仅删除插件目录，不会修改 `~/.ssh/config` 或系统凭据库中的条目。

---

## 本地开发与贡献

```bash
npm install
npm run build:ui   # 使用 esbuild 将 src/ui/ 与 i18n 打包为单文件 dist/app.html
npm test           # 运行迁移、SFTP 安全护栏与 MCP 协议单元测试
```

欢迎提交 Issue 与 Pull Request！详见：
- 贡献指南：[CONTRIBUTING.md](./CONTRIBUTING.md)
- AI 协同开发指南：[AGENTS.md](./AGENTS.md)
- 变更日志：[CHANGELOG.md](./CHANGELOG.md)
- 架构调研与设计记录：[docs/RESEARCH.md](./docs/RESEARCH.md)

### 添加新语言

在 `src/ui/i18n/` 下新增 `<lang>.json` 并在 `src/ui/i18n/index.js` 中注册，然后运行 `npm run build:ui` 与 `npm test` 校验键结构一致性即可。

## 致谢

- 上游灵感与引擎原型：[whitejoce/dsh_ssh](https://github.com/whitejoce/dsh_ssh)
- 开源协议：[MIT License](./LICENSE)
