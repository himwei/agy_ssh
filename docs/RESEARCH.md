# `plugin_ssh_agy` 技术调研与架构可行性报告

> 调研基准：`@local/dsh-ssh@0.4.0`（`github:whitejoce/dsh_ssh`）与 Google Antigravity 插件 / MCP App 规范。  
> 用途：供 **Neon** 正式实现 Antigravity 版 SSH 插件前的架构参考与边界清单。

---

## 1. 结论摘要

**可行性：高。** `dsh_ssh` 并非深度绑死在 DSH 宿主框架上——它本身从 `pi_ssh` 演化而来，核心连接、SFTP、配置解析与输出分页全部封装在纯 Node.js ESM 模块中（唯一运行时第三方依赖为 `ssh2`）。

通过 Antigravity 的 **Plugin Bundle** 架构（`plugin.json` + Stdio `mcp_config.json` + **MCP App** + `skills/` + `rules/`），可以做到：

1. **一套本地 Node.js MCP Server 后端**同时服务 **`agy` CLI**、**Antigravity IDE** 与 **Antigravity 2.0 桌面端**；
2. **IDE / 桌面端额外获得交互式 UI**（主机管理台、状态监控边栏、对话内卡片），`agy` CLI 保留完整无头 SSH/SFTP 工具能力。

---

## 2. 上游 `dsh_ssh`（v0.4.0）架构拆解

上游代码已天然按“核心层 / DSH 适配层 / UI 层”拆分：

| 层级 | 上游文件 | 职责 | 移植到 Antigravity 的策略 |
| :--- | :--- | :--- | :--- |
| **Core 运行时** | `src/core/{config,output,runtime,sftp,transport}.mjs` | OpenSSH 配置解析、输出分页缓存、SFTP 上传下载、SSH2 传输与凭据键格式化 | **几乎零改造成本直接复用** |
| **策略 / 凭据 / 引擎** | `src/{engine,auth,vault,config,policy}.mjs` | 连接引擎与会话输出隔离、交互认证、**三端系统凭据库（Windows CredWriteW / macOS Keychain / Linux secret-tool）**、配置读写备份、`~/.ssh/dsh-ssh.json` 策略 | **直接复用并命名空间化**：AGY 默认使用 `AGY-SSH/password/v1` + `agy-ssh.json`，同时保留只读 `DSH-SSH/password/v1` 适配器用于一键迁移 |
| **宿主适配层** | `index.js`、`src/desk.mjs` | Cordis `TypertRemoteService`（`sshDesk/call`、`sshDesk/manage`）、注册 6 个 Agent 工具与连接池 | **重写为 Stdio MCP Server**：Agent 工具走标准 MCP Tool，UI 管理动作走 `visibility: ["app"]` 的 App-Only MCP Tool |
| **前端 UI 层** | `src/client.js`、`locale/{en,zh}.json` | 主机管理台、输入框切换器、右上角悬浮 HUD、右侧栏面板、工具卡片 | **重构为单文件 MCP App HTML**（基于 `@modelcontextprotocol/ext-apps`） |

### 上游暴露的 6 个 Agent 工具（来自 `src/desk.mjs`）

1. `ssh_connect`：连接用户允许 Agent 自主访问的主机（`autoConnect: true`）。
2. `ssh_exec`：执行非交互式命令，支持 `stdin`、`cwd`、`timeout`（1–600s），超限截断并返回 `outputId`。
3. `ssh_output`：按 `offset` / `limit` / `tail` 分页读取被截断的命令输出。
4. `ssh_upload`：SFTP 上传本地文件或目录到远程主机（支持 `recursive`、`overwrite`）。
5. `ssh_download`：SFTP 下载远程文件或目录到本地（支持 `recursive`、`overwrite`）。
6. `ssh_status`：查看当前连接状态、授权主机列表，或采集只读 Linux 资源指标（CPU、内存、磁盘、负载、Uptime、延迟及最多 8 个自定义指标）。

---

## 3. Antigravity 能力映射与关键差异

### 3.1 能力映射表

| DSH 能力 | Antigravity 对应机制 | 说明 |
| :--- | :--- | :--- |
| `dsh.bundle` 插件清单 | `plugin.json`（JSONC） | 放在 `~/.gemini/config/plugins/<name>/`（开发期可用 `plugins.json` 引用仓库目录） |
| Cordis Host 服务 | `mcp_config.json`（Stdio Transport） | 使用 `${PLUGIN_ROOT}` 定位脚本、`${PLUGIN_DATA}` 持久化插件私有数据；服务名会被命名空间化为 `<plugin>_<server>` |
| 右侧栏「远程 SSH」面板 | MCP App `entrypoints`: `{"type": "aux_pane", "title": "..."}` | 从侧边栏 `+` 菜单打开，或在对话调用该工具后自动打开/刷新；可设 `hideFloatingComposer: true` |
| 独立「SSH 主机管理台」 | MCP App `entrypoints`: `{"type": "global", "title": "..."}` | 从左侧边栏全屏打开；注意 **`global` 视图没有关联会话**，需隐藏 `sendMessage` / `updateModelContext` 按钮 |
| 对话内工具卡片 | MCP Tool `_meta.ui.resourceUri = "ui://..."` | 内联渲染（`inline`），最大高度 800px，自动适应 Light / Dark 主题变量 |
| 管理台 RPC（不暴露给模型） | `_meta.ui.visibility: ["app"]` | App 通过 `app.callServerTool()` 调用，模型完全不可见，保护密码/主机管理操作 |
| Agent 操作规范 | `skills/ssh-ops/SKILL.md` + `rules/AGENTS.md` | 约束分页读取、非交互命令、危险命令确认等 |
| 生命周期安全拦截（可选） | `hooks.json`（必须位于插件根目录） | 可在 `PreToolUse` 对高危远程操作做额外检查 |

### 3.2 CLI vs IDE / 桌面端支持矩阵

| 形态 | 核心 SSH/SFTP 工具 | 交互式管理台 / 面板 UI | 适用方式 |
| :--- | :--- | :--- | :--- |
| **`agy` CLI** | 完全支持（MCP 工具 + Skills + Rules） | 不渲染 HTML UI | 依赖 `~/.ssh/config` 与本地策略 JSON（`autoConnect` 白名单等） |
| **Antigravity IDE / 2.0 桌面端** | 完全支持 | 完全支持（MCP App：`global` / `aux_pane` / `inline`） | 通过侧边栏管理主机、监控状态、浏览 SFTP，并在对话中调用工具 |

### 3.3 实现时必须避开的坑（架构约束）

1. **宿主 UI 注入位置差异（无输入框切换器 & 无右上角常驻浮窗）**
   - Antigravity 不提供往主聊天框底部或主窗口右上角任意挂载 DOM 的接口。
   - **替代设计**：以 `global` 全屏管理台（配置/拓扑/凭据）+ `aux_pane` 侧边栏（连接状态/监控/快捷文件）+ `inline` 结果卡片替代，并通过 `app.updateModelContext()` 将用户选中的主机别名作为上下文 pill 附着到下一条消息中。
2. **会话绑定机制不同**
   - DSH 中 Cordis 在每次调用时能拿到宿主 `sessionId`，从而严格隔离 `shared` / `isolated` 会话。
   - Antigravity 的 Stdio MCP Server 默认按插件全局常驻，MCP 工具入参不自带对话 `sessionId`。
   - **替代设计**：在 MCP Server 内部维护连接池（复用 `ScopedOutputStore` 隔离输出缓存），并提供显式 `connectionId` / `sessionTag`（或默认单活动主机 + 明确授权策略 `autoConnect: true`），严禁将未授权管理态连接隐式暴露给模型。
3. **MCP App 沙盒与体积限制**
   - HTML 资源通过 `ui://...` 提供，MIME 必须为 `text/html;profile=mcp-app`，大小限制 **10 MiB**；必须打包为**单个自包含 HTML**（例如 Vite + `vite-plugin-singlefile` 或 `esbuild` 内联），因为默认 CSP（`default-src 'none'`）禁止外链脚本与样式。
   - `localStorage` / `IndexedDB` / Cookie 在视图关闭或重载后会被丢弃且不跨视图共享；**所有状态必须通过 `app-only` 工具持久化到 MCP Server 本地磁盘（`${PLUGIN_DATA}` / `~/.ssh/`）**。
   - Antigravity **不会发送 `ui/resource-teardown`**，编辑操作必须在变更时立即调用服务端保存。
   - 单次 `CallToolResult` 轨迹存储上限为 **1 MiB**；SFTP 目录列表或大文件内容应由 UI 通过 `app-only` 工具按需拉取，大文件上传/下载直接在本地 MCP Server 读写本地路径（避免把大文件塞进 iframe postMessage）。
4. **Windows 与多语言兼容**
   - 原生插件的 `hooks.json` 必须直接放在插件根目录，不要放在 `hooks/hooks.json`。
   - 开发调试 MCP Server 时，可通过 Language Server `RefreshMcpServers` RPC 重启单个 `<plugin>_<server>` 实例，无需重启整个 IDE。

---

## 4. 建议目录结构与分阶段实现计划（给 Neon）

### 4.1 推荐仓库与插件布局

```text
plugin_ssh_agy/
├── plugin.json                 # Antigravity 插件清单（name, description, logo, suggestedPrompts）
├── mcp_config.json             # Stdio MCP Server 配置（${PLUGIN_ROOT}, ${PLUGIN_DATA}）
├── package.json                # 依赖：@modelcontextprotocol/sdk, @modelcontextprotocol/ext-apps, ssh2
├── rules/
│   └── AGENTS.md               # SSH 工具安全使用常驻规则
├── skills/
│   └── ssh-assistant/
│       └── SKILL.md            # SSH/SFTP 诊断、部署与排障工作流指引
├── src/
│   ├── core/                   # 从 dsh_ssh 迁移/同步的纯 SSH/SFTP 运行时
│   ├── server/                 # Stdio MCP Server（Agent 工具 + app-only 管理/SFTP/监控工具）
│   └── ui/                     # React/TS 前端（Vite singlefile 构建为 dist/app.html）
└── test/                       # 单元测试与 MCP Server 协议冒烟测试
```

### 4.2 建议开发阶段

- **Phase 1 — 无头 MCP MVP（CLI + IDE 通用）**
  - 迁移 `src/core/` 与 `config.mjs` / `policy.mjs` / `vault.mjs` / `engine.mjs`。
  - 实现 Stdio MCP Server，注册 `ssh_connect`、`ssh_exec`、`ssh_output`、`ssh_upload`、`ssh_download`、`ssh_status` 6 个工具。
  - 在 `agy` CLI 与 Antigravity 对话中完成端到端 SSH/SFTP 验证。
- **Phase 2 — MCP App 交互 UI（IDE / Antigravity 2.0）**
  - 新增 `ui://ssh/app.html` 资源与 `open_ssh_panel` 入口工具（声明 `aux_pane` 与 `global` entrypoints）。
  - 增加 `visibility: ["app"]` 管理工具（主机增删改、测试连接、密码写入 Vault、SFTP 目录浏览与传输、Linux 指标轮询）。
  - 适配 `useHostStyles` / `onhostcontextchanged` 响应 Light/Dark 主题变量，并在 `global` 模式下依据 `app.getHostCapabilities()` 隐藏依赖会话的按钮。
- **Phase 3 — 规则、技能与加固**
  - 完善 `rules/AGENTS.md` 与 `skills/ssh-assistant/SKILL.md`。
  - 增加闲置连接回收、输出截断与大文件 SFTP 单元测试，清理遗留临时状态。

---

## 5. 一键从 `dsh_ssh` 迁移机制（已实现）

为降低现有 DSH 用户切换成本，插件内置了 `src/migrate.mjs`、Agent 工具 `ssh_migrate_from_dsh` 以及 MCP App 中的 **DSH Migrate** 面板：

1. **自动发现源配置**：默认探测 `~/.ssh/dsh-ssh.json`（也支持手动指定自定义 `sourcePolicyPath` 或目录）。
2. **策略安全合并与备份**：迁移全局 `connectionMode`、`standbyIdleMin`、`sshConfigPath`、各主机 `autoConnect` / `connectionMode` / `note` / `defaultCwd`、以及最多 8 个自定义监控指标（自动跳过 DSH 专有 `sessionBindings`）；写入前若目标 `agy-ssh.json` 已存在则自动生成时间戳备份。支持 `merge`（默认保留 AGY 已有配置）与 `overwrite` 两种冲突策略，并支持 `dryRun: true` 预览变更。
3. **跨平台系统凭据库无明文迁移**：利用参数化后的 `src/vault.mjs`，先通过 `.has()` 在预览阶段检测 `DSH-SSH/password/v1` 中哪些别名存在已保存密码；执行迁移时在本地进程内存中直接从 `DSH-SSH/password/v1` 复制到 `AGY-SSH/password/v1`，**全程不向模型或前端 UI 暴露任何密码明文**。
