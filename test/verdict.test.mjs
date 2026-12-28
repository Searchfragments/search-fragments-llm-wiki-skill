import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mapElement, tally, verdictLabelFor, webSources } from '../scripts/check-note.mjs'

test('verdict mapping matches Found / Leads / Contradicted / Not reachable / Not checked', () => {
  assert.equal(verdictLabelFor({ status: 'checked', verdict: 'supported', served_label: null }), 'Found')
  assert.equal(verdictLabelFor({ status: 'checked', verdict: 'ORIGIN_OF_TRUTH' }), 'Found')
  assert.equal(verdictLabelFor({ status: 'checked', verdict: 'REGISTRY_RECORD' }), 'Found')
  assert.equal(verdictLabelFor({ status: 'checked', verdict: 'partially_supported' }), 'Leads')
  assert.equal(verdictLabelFor({ status: 'checked', verdict: 'PARTIAL_ORIGIN' }), 'Leads')
  assert.equal(verdictLabelFor({ status: 'checked', verdict: 'insufficient_evidence' }), 'Leads')
  assert.equal(verdictLabelFor({ status: 'checked', verdict: 'unsupported' }), 'Contradicted')
  assert.equal(verdictLabelFor({ status: 'checked', verdict: 'NOT_REACHABLE' }), 'Not reachable')
  assert.equal(verdictLabelFor({ status: 'skipped', verdict: 'supported' }), 'Not checked')
  assert.equal(verdictLabelFor({ status: 'checked', verdict: null }), 'Not reachable')
})

test('mapElement keeps original web source URLs and ignores local raw paths', () => {
  const point = mapElement({
    status: 'checked',
    verdict: 'unsupported',
    served_label: 'Found',
    text: 'The Great Wall is visible from the Moon.',
    stated_limits: 'Sources say otherwise.',
    evidence: [
      { title: 'NASA', url: 'https://www.nasa.gov/wall', quote: 'not visible' },
      { title: 'local clip', url: 'raw/articles/wall.md', quote: 'vault copy' },
    ],
  })
  assert.equal(point.label, 'Contradicted')
  assert.equal(point.sources.length, 1)
  assert.equal(point.sources[0].url, 'https://www.nasa.gov/wall')
  assert.equal(point.sources[0].host, 'nasa.gov')
  assert.equal(point.note, 'Sources say otherwise.')
})

test('webSources keeps http(s) URLs only', () => {
  const sources = webSources([
    { title: 'Paper', url: 'https://example.org/paper' },
    { title: 'Vault', url: 'raw/papers/paper.md' },
    { title: 'File', url: 'file:///tmp/paper.md' },
  ])
  assert.deepEqual(
    sources.map((s) => s.url),
    ['https://example.org/paper'],
  )
})

test('tally counts each verdict label', () => {
  const points = [
    { label: 'Found' },
    { label: 'Leads' },
    { label: 'Contradicted' },
    { label: 'Not reachable' },
    { label: 'Not checked' },
  ]
  assert.deepEqual(tally(points), {
    Found: 1,
    Leads: 1,
    Contradicted: 1,
    'Not reachable': 1,
    'Not checked': 1,
  })
})
