import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { describe, it } from 'node:test'
import { readConfig } from '../src/platform/config.ts'
import { findConnector } from '../src/platform/gateway.ts'

describe('finding the connector for Claude', () => {
  const find = async (...providers: string[]): Promise<string> => {
    const connections = providers.map((provider) => ({ provider, gateway_base_url: `http://gateway/${provider}/id` }))
    const server = createServer((_request, response) => response.end(JSON.stringify({ connections })))
    await new Promise<void>((resolve) => server.listen(0, resolve))
    const { port } = server.address() as AddressInfo
    return findConnector(readConfig({ GATEWAY_HOST: `http://localhost:${port}` }), 'anthropic').finally(() => server.close())
  }

  it('takes linked billing first, then an API key', async () => {
    assert.equal(await find('box', 'anthropic', 'claude'), 'http://gateway/claude/id')
    assert.equal(await find('anthropic'), 'http://gateway/anthropic/id')
    await assert.rejects(find('box'), /no access/)
  })
})
