import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js'
import { createSshManager } from './pool.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN_ROOT = path.resolve(__dirname, '..', '..')
export const APP_URI = 'ui://agy-ssh/app.html'
export const APP_MIME = 'text/html;profile=mcp-app'

function parseArg(prefix) {
  const hit = process.argv.find(arg => arg.startsWith(prefix))
  return hit ? hit.slice(prefix.length) : ''
}

function loadAppHtml() {
  const htmlPath = process.env.AGY_SSH_APP_HTML || path.join(PLUGIN_ROOT, 'dist', 'app.html')
  if (fs.existsSync(htmlPath)) {
    return fs.readFileSync(htmlPath, 'utf8')
  }
  return `<!doctype html><html><body style="font-family:system-ui;padding:16px"><h3>AGY SSH UI not built</h3><p>Run <code>npm run build:ui</code> inside the plugin directory.</p></body></html>`
}

function formatExecText(v) {
  const pageInfo = v.totalLines != null
    ? `lines ${v.startLine}-${v.endLine}/${v.totalLines}${v.hasMore ? ` (hasMore=true, nextOffset=${v.nextOffset})` : ' (end)'}`
    : ''
  return [
    v.text,
    v.exitCode != null ? `exit ${v.exitCode}` : '',
    pageInfo,
    v.outputId ? `outputId ${v.outputId}` : '',
  ].filter(Boolean).join('\n') || v.status || 'OK'
}

export function buildToolList() {
  return [
    {
      name: 'open_ssh_manager',
      title: 'SSH Hosts',
      description: 'Open the interactive AGY SSH Host Manager, live Linux metrics panel, SFTP browser, and one-click dsh_ssh migration panel.',
      inputSchema: {
        type: 'object',
        properties: {
          tab: {
            type: 'string',
            enum: ['hosts', 'metrics', 'sftp', 'migrate'],
            description: 'Optional initial tab to display.',
          },
        },
        additionalProperties: false,
      },
      _meta: {
        ui: { resourceUri: APP_URI },
        'com.google.antigravity/ui': {
          entrypoints: [
            { type: 'aux_pane', title: 'SSH', hideFloatingComposer: true },
            { type: 'global', title: 'SSH Hosts' },
          ],
        },
      },
    },
    {
      name: 'ssh_connect',
      description: 'Connect to an SSH host enabled for autonomous agent access (autoConnect: true). Reuses pooled connections when available.',
      inputSchema: {
        type: 'object',
        properties: {
          host: { type: 'string', minLength: 1, description: 'Exact SSH alias from ~/.ssh/config with autoConnect enabled.' },
        },
        required: ['host'],
        additionalProperties: false,
      },
    },
    {
      name: 'ssh_exec',
      description: 'Execute a non-interactive shell command on an authorized connected SSH host (default timeout 30s, max 600s). Output over ~8 KiB/call is truncated and returns an outputId for ssh_output.',
      inputSchema: {
        type: 'object',
        properties: {
          host: { type: 'string', minLength: 1, description: 'Exact connected SSH alias.' },
          command: { type: 'string', minLength: 1, description: 'Non-interactive remote shell command.' },
          stdin: { type: 'string', description: 'Optional UTF-8 text (up to 512 KiB) piped to remote stdin.' },
          cwd: { type: 'string', minLength: 1, description: 'Remote working directory (defaults to host defaultCwd or remote home).' },
          timeout: { type: 'integer', minimum: 1, maximum: 600, default: 30, description: 'Execution timeout in seconds (1-600).' },
        },
        required: ['host', 'command'],
        additionalProperties: false,
      },
    },
    {
      name: 'ssh_output',
      description: 'Read a page of truncated output returned by ssh_exec using its outputId.',
      inputSchema: {
        type: 'object',
        properties: {
          host: { type: 'string', minLength: 1, description: 'Optional connected SSH alias (defaults to active host).' },
          outputId: { type: 'string', pattern: '^[0-9a-fA-F-]+:out_\\d+$', description: 'Exact outputId returned by ssh_exec.' },
          offset: { type: 'integer', minimum: 1, default: 1, description: '1-based starting line number.' },
          limit: { type: 'integer', minimum: 1, maximum: 2000, default: 200, description: 'Maximum lines to return.' },
          tail: { type: 'integer', minimum: 1, maximum: 2000, description: 'Read the last N lines (overrides offset/limit).' },
        },
        required: ['outputId'],
        additionalProperties: false,
      },
    },
    {
      name: 'ssh_upload',
      description: 'Upload a local file or directory over SFTP to a connected SSH host. localPath must be an absolute path.',
      inputSchema: {
        type: 'object',
        properties: {
          host: { type: 'string', minLength: 1, description: 'Exact connected SSH alias.' },
          localPath: { type: 'string', minLength: 1, description: 'Absolute local source file or directory path.' },
          remotePath: { type: 'string', minLength: 1, description: 'Remote destination path on the SSH host.' },
          recursive: { type: 'boolean', default: false, description: 'Upload directories recursively.' },
          overwrite: { type: 'boolean', default: false, description: 'Allow replacing existing remote files.' },
          timeout: { type: 'integer', minimum: 1, maximum: 600, default: 30 },
        },
        required: ['host', 'localPath', 'remotePath'],
        additionalProperties: false,
      },
    },
    {
      name: 'ssh_download',
      description: 'Download a remote file or directory over SFTP from a connected SSH host to an absolute local path.',
      inputSchema: {
        type: 'object',
        properties: {
          host: { type: 'string', minLength: 1, description: 'Exact connected SSH alias.' },
          remotePath: { type: 'string', minLength: 1, description: 'Remote source file or directory path.' },
          localPath: { type: 'string', minLength: 1, description: 'Absolute local destination path.' },
          recursive: { type: 'boolean', default: false, description: 'Download directories recursively.' },
          overwrite: { type: 'boolean', default: false, description: 'Allow replacing existing local files.' },
          timeout: { type: 'integer', minimum: 1, maximum: 600, default: 30 },
        },
        required: ['host', 'remotePath', 'localPath'],
        additionalProperties: false,
      },
    },
    {
      name: 'ssh_status',
      description: 'Inspect current SSH connection status, authorized auto-connect hosts, or sample read-only Linux metrics (CPU, memory, disk, load, uptime, latency, custom metrics).',
      inputSchema: {
        type: 'object',
        properties: {
          host: { type: 'string', minLength: 1, description: 'Optional SSH alias (defaults to active host).' },
          metrics: { type: 'boolean', default: false, description: 'Sample read-only Linux resource metrics.' },
        },
        additionalProperties: false,
      },
      _meta: {
        ui: { resourceUri: APP_URI },
      },
    },
    {
      name: 'ssh_migrate_from_dsh',
      description: 'One-click migration of dsh_ssh configuration (~/.ssh/dsh-ssh.json: global mode, standby idle timeout, custom SSH config path, per-host autoConnect/note/defaultCwd policies, custom metrics) and optional OS vault credentials into AGY SSH. Supports dryRun preview.',
      inputSchema: {
        type: 'object',
        properties: {
          sourcePolicyPath: { type: 'string', description: 'Optional custom path to dsh-ssh.json (defaults to ~/.ssh/dsh-ssh.json).' },
          strategy: { type: 'string', enum: ['merge', 'overwrite'], default: 'merge', description: 'Conflict strategy when AGY SSH already has entries.' },
          migrateVault: { type: 'boolean', default: true, description: 'Copy saved SSH passwords from DSH system vault to AGY system vault without exposing plaintext.' },
          dryRun: { type: 'boolean', default: false, description: 'Preview migration changes without writing files or credentials.' },
        },
        additionalProperties: false,
      },
    },

    // --- App-Only Tools (hidden from model, callable only by MCP App UI) ---
    {
      name: 'app_ssh_snapshot',
      description: 'Get full SSH manager state for UI.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'app_ssh_save_host_policy',
      description: 'Persist host policy changes immediately.',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', minLength: 1 },
          autoConnect: { type: 'boolean' },
          connectionMode: { type: 'string', enum: ['inherit', 'shared', 'isolated'] },
          note: { type: 'string' },
          defaultCwd: { type: 'string' },
        },
        required: ['alias'],
        additionalProperties: false,
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'app_ssh_save_global_policy',
      description: 'Persist global SSH policy settings.',
      inputSchema: {
        type: 'object',
        properties: {
          connectionMode: { type: 'string', enum: ['shared', 'isolated'] },
          standbyIdleMin: { type: 'integer', minimum: 0, maximum: 1440 },
          sshConfigPath: { type: 'string' },
        },
        additionalProperties: false,
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'app_ssh_connect_start',
      description: 'Start interactive SSH connection for a host.',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', minLength: 1 },
          authorizeAgent: { type: 'boolean', default: false },
        },
        required: ['alias'],
        additionalProperties: false,
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'app_ssh_connect_respond',
      description: 'Submit interactive SSH challenge answer (host-key trust / password / passphrase).',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', minLength: 1 },
          id: { type: 'string', minLength: 1 },
          value: { type: 'string' },
          remember: { type: 'boolean' },
          save: { type: 'boolean' },
        },
        required: ['alias', 'id'],
        additionalProperties: false,
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'app_ssh_disconnect',
      description: 'Disconnect an active SSH host.',
      inputSchema: {
        type: 'object',
        properties: { alias: { type: 'string' } },
        additionalProperties: false,
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'app_ssh_metrics',
      description: 'Sample live Linux metrics for a connected host.',
      inputSchema: {
        type: 'object',
        properties: { alias: { type: 'string', minLength: 1 } },
        required: ['alias'],
        additionalProperties: false,
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'app_ssh_sftp_list',
      description: 'List remote directory entries via SFTP.',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', minLength: 1 },
          path: { type: 'string', default: '.' },
        },
        required: ['alias'],
        additionalProperties: false,
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'app_ssh_sftp_read_text',
      description: 'Read up to 256 KiB of a remote text file for preview.',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', minLength: 1 },
          path: { type: 'string', minLength: 1 },
        },
        required: ['alias', 'path'],
        additionalProperties: false,
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'app_ssh_sftp_mkdir',
      description: 'Create a directory on the remote host via SFTP.',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', minLength: 1 },
          dir: { type: 'string', default: '.' },
          name: { type: 'string', minLength: 1 },
        },
        required: ['alias', 'name'],
        additionalProperties: false,
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'app_ssh_sftp_rename',
      description: 'Rename a remote file or directory via SFTP.',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', minLength: 1 },
          path: { type: 'string', minLength: 1 },
          newName: { type: 'string', minLength: 1 },
        },
        required: ['alias', 'path', 'newName'],
        additionalProperties: false,
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'app_ssh_sftp_remove',
      description: 'Remove a remote file or empty directory via SFTP.',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', minLength: 1 },
          path: { type: 'string', minLength: 1 },
          kind: { type: 'string', enum: ['file', 'dir', 'link', 'other'] },
        },
        required: ['alias', 'path'],
        additionalProperties: false,
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'app_ssh_sftp_download',
      description: 'Download a remote file (up to 8 MiB) as base64 for browser save.',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', minLength: 1 },
          path: { type: 'string', minLength: 1 },
        },
        required: ['alias', 'path'],
        additionalProperties: false,
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'app_ssh_sftp_upload',
      description: 'Upload a file (up to 8 MiB, base64) into a remote directory via SFTP.',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', minLength: 1 },
          dir: { type: 'string', default: '.' },
          name: { type: 'string', minLength: 1 },
          base64: { type: 'string' },
          overwrite: { type: 'boolean', default: false },
        },
        required: ['alias', 'name', 'base64'],
        additionalProperties: false,
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'app_ssh_save_host_config',
      description: 'Add or update a Host block in ~/.ssh/config with automatic backup.',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', description: 'Existing alias to edit, or empty string to add a new Host.' },
          fields: {
            type: 'object',
            properties: {
              Host: { type: 'string' },
              HostName: { type: 'string' },
              User: { type: 'string' },
              Port: { type: 'string' },
              IdentityFile: { type: 'string' },
              ProxyJump: { type: 'string' },
            },
            additionalProperties: false,
          },
        },
        required: ['fields'],
        additionalProperties: false,
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'app_ssh_migrate_dsh',
      description: 'Preview or apply one-click DSH migration from UI.',
      inputSchema: {
        type: 'object',
        properties: {
          sourcePolicyPath: { type: 'string' },
          strategy: { type: 'string', enum: ['merge', 'overwrite'], default: 'merge' },
          migrateVault: { type: 'boolean', default: true },
          dryRun: { type: 'boolean', default: false },
        },
        additionalProperties: false,
      },
      _meta: { ui: { visibility: ['app'] } },
    },
  ]
}

export function createAgySshServer({ dataDir = '', configFile = '', manager: customManager } = {}) {
  const manager = customManager || createSshManager({ dataDir, configFile })
  const server = new Server(
    { name: 'agy-ssh', version: '0.1.0' },
    { capabilities: { tools: {}, resources: {} } },
  )

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: buildToolList(),
  }))

  server.setRequestHandler(ListResourcesRequestSchema, async () => ({
    resources: [
      {
        uri: APP_URI,
        name: 'AGY SSH Host Manager',
        description: 'Interactive SSH host manager, live metrics, SFTP browser, and DSH migration UI',
        mimeType: APP_MIME,
        _meta: { ui: { prefersBorder: false } },
      },
    ],
  }))

  server.setRequestHandler(ReadResourceRequestSchema, async req => {
    if (req.params.uri !== APP_URI) {
      throw new Error(`Unknown resource URI: ${req.params.uri}`)
    }
    return {
      contents: [
        {
          uri: APP_URI,
          mimeType: APP_MIME,
          text: loadAppHtml(),
          _meta: { ui: { prefersBorder: false } },
        },
      ],
    }
  })

  server.setRequestHandler(CallToolRequestSchema, async req => {
    const name = req.params.name
    const args = req.params.arguments || {}
    try {
      if (name === 'open_ssh_manager') {
        const snapshot = await manager.getSnapshot()
        return {
          content: [{ type: 'text', text: `AGY SSH Manager ready (${snapshot.hosts.length} hosts configured, active: ${snapshot.activeAlias || 'none'}).` }],
          structuredContent: { view: 'manager', initialTab: args.tab || 'hosts', snapshot },
        }
      }
      if (name === 'ssh_migrate_from_dsh' || name === 'app_ssh_migrate_dsh') {
        const report = await manager.runMigration(args)
        const summary = report.dshPolicyFound
          ? `${report.dryRun ? '[Dry Run] ' : ''}DSH migration ${report.policyChanged ? 'completed' : 'had no policy changes'}: +${report.policy.hostsAdded.length} hosts added, ${report.policy.hostsUpdated.length} updated, ${report.vault.copied.length} vault credentials copied.`
          : `No dsh-ssh.json found at ${report.sourcePolicyPath}.`
        return {
          content: [{ type: 'text', text: `${summary}\n${JSON.stringify(report, null, 2)}` }],
          structuredContent: report,
        }
      }
      if (name === 'app_ssh_snapshot') {
        const snapshot = await manager.getSnapshot()
        return { content: [{ type: 'text', text: 'OK' }], structuredContent: snapshot }
      }
      if (name === 'app_ssh_save_host_policy') {
        manager.updateHostPolicy(args)
        const snapshot = await manager.getSnapshot()
        return { content: [{ type: 'text', text: 'Saved host policy.' }], structuredContent: snapshot }
      }
      if (name === 'app_ssh_save_global_policy') {
        manager.updateGlobalPolicy(args)
        const snapshot = await manager.getSnapshot()
        return { content: [{ type: 'text', text: 'Saved global policy.' }], structuredContent: snapshot }
      }
      if (name === 'app_ssh_save_host_config') {
        manager.saveHostConfig(args)
        const snapshot = await manager.getSnapshot()
        return { content: [{ type: 'text', text: 'Saved SSH config.' }], structuredContent: snapshot }
      }
      if (name === 'app_ssh_connect_start') {
        const res = await manager.startInteractiveLogin(args.alias, { authorizeAgent: args.authorizeAgent })
        return { content: [{ type: 'text', text: res.state }], structuredContent: res }
      }
      if (name === 'app_ssh_connect_respond') {
        const res = await manager.respondInteractiveLogin(args.alias, args)
        return { content: [{ type: 'text', text: res.state }], structuredContent: res }
      }
      if (name === 'app_ssh_disconnect') {
        const res = await manager.disconnect(args.alias)
        const snapshot = await manager.getSnapshot()
        return { content: [{ type: 'text', text: 'Disconnected.' }], structuredContent: { ...res, snapshot } }
      }
      if (name === 'app_ssh_metrics') {
        const metrics = await manager.getHostMetrics(args.alias)
        return { content: [{ type: 'text', text: 'OK' }], structuredContent: metrics }
      }
      if (name === 'app_ssh_sftp_list') {
        const listing = await manager.listRemoteDir(args.alias, args.path || '.')
        return { content: [{ type: 'text', text: 'OK' }], structuredContent: listing }
      }
      if (name === 'app_ssh_sftp_read_text') {
        const preview = await manager.readRemoteTextFile(args.alias, args.path)
        return { content: [{ type: 'text', text: 'OK' }], structuredContent: preview }
      }
      if (name === 'app_ssh_sftp_mkdir') {
        const res = await manager.mkdirRemote(args.alias, args.dir || '.', args.name)
        return { content: [{ type: 'text', text: 'OK' }], structuredContent: res }
      }
      if (name === 'app_ssh_sftp_rename') {
        const res = await manager.renameRemotePath(args.alias, args.path, args.newName)
        return { content: [{ type: 'text', text: 'OK' }], structuredContent: res }
      }
      if (name === 'app_ssh_sftp_remove') {
        const res = await manager.removeRemotePath(args.alias, args.path, args.kind)
        return { content: [{ type: 'text', text: 'OK' }], structuredContent: res }
      }
      if (name === 'app_ssh_sftp_download') {
        const res = await manager.downloadRemoteBytes(args.alias, args.path)
        return { content: [{ type: 'text', text: 'OK' }], structuredContent: res }
      }
      if (name === 'app_ssh_sftp_upload') {
        const res = await manager.uploadRemoteBytes(args.alias, args.dir || '.', args.name, args.base64, args.overwrite === true)
        return { content: [{ type: 'text', text: 'OK' }], structuredContent: res }
      }

      // Core 6 Agent tools
      const res = await manager.runAgentTool(name, args)
      const text = name === 'ssh_status' ? res.text : formatExecText(res)
      const structuredContent = name === 'ssh_status'
        ? { view: 'status', host: args?.host || res.data?.host || '', isMetrics: Boolean(args?.metrics), status: res.data }
        : res
      return {
        content: [{ type: 'text', text }],
        structuredContent,
      }
    } catch (err) {
      return {
        isError: true,
        content: [{ type: 'text', text: err?.message || 'SSH tool error' }],
      }
    }
  })

  return { server, manager }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const dataDir = parseArg('--data-dir=') || process.env.AGY_SSH_DATA_DIR || ''
  const configFile = parseArg('--ssh-config=') || process.env.AGY_SSH_CONFIG || ''
  const { server, manager } = createAgySshServer({ dataDir, configFile })
  const transport = new StdioServerTransport()
  await server.connect(transport)
  const cleanup = async () => {
    await manager.dispose()
    process.exit(0)
  }
  process.on('SIGINT', cleanup)
  process.on('SIGTERM', cleanup)
}
