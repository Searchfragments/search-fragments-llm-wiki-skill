import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  CLIENT_NAME,
  PROTOCOL_VERSION,
  USER_AGENT,
  VERSION,
  LimitError,
  createMcpClient,
  isLimitSignal,
} from '../scripts/check-note.mjs'
import { initOk, jsonResponse, recorder, scanResult, toolOk } from './helpers.mjs'

test('initialize sends clientInfo, User-Agent, and echoes Mcp-Session-Id', async () => {
  const { calls, fetchImpl } = recorder(({ body }) => {
    if (body.method === 'initialize') {
      return jsonResponse(initOk(), { headers: { 'Mcp-Session-Id': 'sess-123' } })
    }
    if (body.method === 'notifications/initialized') return jsonResponse('', { status: 202 })
    return jsonResponse(toolOk(scanResult([])))
  })
  const client = createMcpClient({ fetchImpl, endpoint: 'https://example.test/mcp' })
  await client.initialize()
  await client.callTool('scan_document', { document: 'Hello.', offset: 0 })

  assert.equal(calls[0].body.method, 'initialize')
  assert.equal(calls[0].body.params.protocolVersion, PROTOCOL_VERSION)
  assert.deepEqual(calls[0].body.params.clientInfo, { name: CLIENT_NAME, version: VERSION })
  assert.equal(calls[0].headers['user-agent'], USER_AGENT)
  const later = calls.find((c) => c.body.method === 'tools/call')
  assert.equal(later.headers['mcp-session-id'], 'sess-123')
})

test('scan_document pages with offset in steps of 25', async () => {
  const offsets = []
  const { fetchImpl } = recorder(({ body }) => {
    if (body.method === 'initialize') return jsonResponse(initOk(), { headers: { 'mcp-session-id': 's' } })
    if (body.method === 'notifications/initialized') return jsonResponse('', { status: 202 })
    offsets.push(body.params.arguments.offset)
    if (body.params.arguments.offset === 0) {
      const elements = Array.from({ length: 25 }, (_, i) => ({
        status: 'checked',
        verdict: 'supported',
        text: `Point ${i}`,
        evidence: [],
      }))
      return jsonResponse(toolOk(scanResult(elements, 30)))
    }
    const elements = Array.from({ length: 5 }, (_, i) => ({
      status: 'checked',
      verdict: 'supported',
      text: `Point ${25 + i}`,
      evidence: [],
    }))
    return jsonResponse(toolOk(scanResult(elements, 30)))
  })
  const client = createMcpClient({ fetchImpl })
  const points = await client.scanDocument('long note')
  assert.deepEqual(offsets, [0, 25])
  assert.equal(points.length, 30)
  assert.equal(points[0].label, 'Found')
})

test('SEARCH_FRAGMENTS_API_KEY is sent as Authorization Bearer when present', async () => {
  const { calls, fetchImpl } = recorder(({ body }) => {
    if (body.method === 'initialize') return jsonResponse(initOk())
    if (body.method === 'notifications/initialized') return jsonResponse('', { status: 202 })
    return jsonResponse(toolOk(scanResult([])))
  })
  const client = createMcpClient({ fetchImpl, apiKey: 'sf_test_key' })
  await client.scanDocument('A short note.')
  assert.equal(calls[0].headers.authorization, 'Bearer sf_test_key')
})

test('run_tag is sent on scan_document with x-sf-exclude-graph: 1', async () => {
  const { calls, fetchImpl } = recorder(({ body }) => {
    if (body.method === 'initialize') return jsonResponse(initOk())
    if (body.method === 'notifications/initialized') return jsonResponse('', { status: 202 })
    return jsonResponse(
      toolOk(scanResult([{ status: 'checked', verdict: 'supported', text: 'A', evidence: [] }])),
    )
  })
  const client = createMcpClient({ fetchImpl, runTag: 'wiki-e2e' })
  await client.scanDocument('A short note.')
  const scan = calls.find((c) => c.body.method === 'tools/call')
  assert.equal(scan.body.params.arguments.run_tag, 'wiki-e2e')
  assert.equal(scan.headers['x-sf-exclude-graph'], '1')
  assert.equal(calls[0].headers['x-sf-exclude-graph'], '1')
})

test('HTTP 429 and daily-cap tool errors become LimitError', async () => {
  assert.equal(isLimitSignal({ status: 429, text: '' }), true)
  assert.equal(
    isLimitSignal({
      text: 'Daily free limit reached; resets in about 2 hours (00:00 UTC). [limit: daily_limit_reached]',
    }),
    true,
  )

  const { fetchImpl } = recorder(({ body }) => {
    if (body.method === 'initialize') return jsonResponse(initOk())
    if (body.method === 'notifications/initialized') return jsonResponse('', { status: 202 })
    return jsonResponse({
      jsonrpc: '2.0',
      id: 2,
      result: {
        isError: true,
        content: [
          {
            type: 'text',
            text: 'Daily free limit reached; resets in about 2 hours (00:00 UTC). [limit: daily_limit_reached; limit_per_day=100]',
          },
        ],
      },
    })
  })
  const client = createMcpClient({ fetchImpl })
  await assert.rejects(() => client.scanDocument('A short note.'), (err) => err instanceof LimitError)
})
