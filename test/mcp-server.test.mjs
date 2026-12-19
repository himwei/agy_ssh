import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { APP_MIME, APP_URI, createAgySshServer } from '../src/server/index.mjs'

test('MCP Server exposes tools, MCP App resource, entrypoints, and DSH migration tool', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ssh-mcp-'))
  try {
    const sshConfig = path.join(tmp, 'config')
    const dshPolicy = path.join(tmp, 'dsh-ssh.json')
    const dataDir = path.join(tmp, 'data')
    fs.writeFileSync(sshConfig, 'Host devbox\n  HostName 127.0.0.1\n  User dev\n', 'utf8')
    fs.writeFileSync(dshPolicy, JSON.stringify({
      connectionMode: 'shared',
      standbyIdleMin: 20,
      hosts: { devbox: { autoConnect: true, note: 'Local dev' } },
      metrics: { custom: [] },
    }), 'utf8')

    const { server, manager } = createAgySshServer({ dataDir, configFile: sshConfig })
    const client = new Client({ name: 'test-client', version: '1.0.0' })
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
    await Promise.all([
      server.connect(serverTransport),
      client.connect(clientTransport),
    ])

    try {
      const { tools } = await client.listTools()
      const names = tools.map(t => t.name)
      for (const expected of [
        'open_ssh_manager',
        'ssh_connect',
        'ssh_exec',
        'ssh_output',
        'ssh_upload',
        'ssh_download',
        'ssh_status',
        'ssh_migrate_from_dsh',
        'app_ssh_snapshot',
        'app_ssh_migrate_dsh',
        'app_ssh_sftp_read_text',
        'app_ssh_sftp_mkdir',
        'app_ssh_sftp_rename',
        'app_ssh_sftp_remove',
        'app_ssh_sftp_download',
        'app_ssh_sftp_upload',
      ]) {
        assert.ok(names.includes(expected), `Missing tool ${expected}`)
      }

      for (const appName of [
        'app_ssh_snapshot',
        'app_ssh_sftp_read_text',
        'app_ssh_sftp_mkdir',
        'app_ssh_sftp_rename',
        'app_ssh_sftp_remove',
        'app_ssh_sftp_download',
        'app_ssh_sftp_upload',
      ]) {
        const tool = tools.find(t => t.name === appName)
        assert.deepEqual(tool._meta?.ui?.visibility, ['app'], `${appName} must be app-only`)
      }

      const managerTool = tools.find(t => t.name === 'open_ssh_manager')
      assert.equal(managerTool._meta?.ui?.resourceUri, APP_URI)
      const entryTypes = (managerTool._meta?.['com.google.antigravity/ui']?.entrypoints || []).map(e => e.type)
      assert.deepEqual(entryTypes.sort(), ['aux_pane', 'global'])

      const appOnlyTool = tools.find(t => t.name === 'app_ssh_snapshot')
      assert.deepEqual(appOnlyTool._meta?.ui?.visibility, ['app'])

      const { resources } = await client.listResources()
      assert.equal(resources.length, 1)
      assert.equal(resources[0].uri, APP_URI)
      assert.equal(resources[0].mimeType, APP_MIME)

      const resHtml = await client.readResource({ uri: APP_URI })
      assert.equal(resHtml.contents[0].mimeType, APP_MIME)
      assert.ok(resHtml.contents[0].text.includes('<!doctype html>'))

      // Run one-click DSH migration via MCP tool
      const migRes = await client.callTool({
        name: 'ssh_migrate_from_dsh',
        arguments: { sourcePolicyPath: dshPolicy, migrateVault: false, dryRun: false },
      })
      assert.equal(migRes.isError, undefined)
      assert.equal(migRes.structuredContent.dshPolicyFound, true)
      assert.deepEqual(migRes.structuredContent.policy.hostsAdded, ['devbox'])

      // Now ssh_status should list devbox as an authorized autoConnect host
      const statusRes = await client.callTool({ name: 'ssh_status', arguments: {} })
      assert.equal(statusRes.isError, undefined)
      assert.equal(statusRes.structuredContent.status.autoConnectHosts[0].alias, 'devbox')

      // Entrypoint call with empty {} must succeed
      const openRes = await client.callTool({ name: 'open_ssh_manager', arguments: {} })
      assert.equal(openRes.isError, undefined)
      assert.equal(openRes.structuredContent.snapshot.hosts[0].alias, 'devbox')
      assert.equal(openRes.structuredContent.snapshot.hosts[0].policy.autoConnect, true)
      assert.ok(typeof openRes.structuredContent.snapshot.customConfigPath === 'string')

      // SFTP app-only actions on disconnected host return clean MCP error
      const readErr = await client.callTool({
        name: 'app_ssh_sftp_read_text',
        arguments: { alias: 'devbox', path: '/etc/hosts' },
      })
      assert.equal(readErr.isError, true)
      assert.match(readErr.content[0].text, /not connected/i)
    } finally {
      await client.close()
      await server.close()
      await manager.dispose()
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})

test('i18n zh.json and en.json have identical key structure', () => {
  const flatten = (obj, prefix = '') => Object.entries(obj).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k
    return v && typeof v === 'object' && !Array.isArray(v) ? flatten(v, key) : [key]
  }).sort()
  const zh = JSON.parse(fs.readFileSync(path.resolve('src/ui/i18n/zh.json'), 'utf8'))
  const en = JSON.parse(fs.readFileSync(path.resolve('src/ui/i18n/en.json'), 'utf8'))
  assert.deepEqual(flatten(zh), flatten(en))
})
