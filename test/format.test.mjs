import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  BLOCK_END,
  BLOCK_START,
  NOT_REACHABLE_NOTE,
  formatVerdictBlock,
  stripVerdictBlock,
  upsertVerdictBlock,
} from '../scripts/check-note.mjs'

const points = [
  {
    label: 'Found',
    text: 'Marie Curie won two Nobel Prizes.',
    note: '',
    sources: [
      {
        title: 'Nobel Prize',
        url: 'https://www.nobelprize.org/curie',
        quote: 'two Nobel Prizes',
        host: 'nobelprize.org',
      },
    ],
  },
  {
    label: 'Not reachable',
    text: 'A half-remembered paper.',
    note: '',
    sources: [],
  },
]

test('verdict block matches Obsidian export conventions', () => {
  const block = formatVerdictBlock({ filePath: 'entities/curie.md', date: '2026-12-28', points })
  assert.match(block, /^## Checked by Search Fragments/m)
  assert.match(block, /`entities\/curie.md` · 2026-12-28/)
  assert.match(block, /Found 1 · Leads 0 · Contradicted 0 · Not reachable 1/)
  assert.match(block, /\*\*Found\*\* #search-fragments #found/)
  assert.match(block, /\*\*Not reachable\*\* #search-fragments #not-reachable/)
  assert.match(block, /\[Nobel Prize\]\(<https:\/\/www.nobelprize.org\/curie>\) \(nobelprize.org\)/)
  assert.match(block, /> two Nobel Prizes/)
  assert.ok(block.includes(NOT_REACHABLE_NOTE))
})

test('idempotent --write inserts then updates the verdict block', () => {
  const first = upsertVerdictBlock('# Note\n', '## Checked by Search Fragments\n')
  assert.ok(first.includes(BLOCK_START))
  assert.ok(first.includes(BLOCK_END))
  const second = upsertVerdictBlock(first, '## Checked by Search Fragments\nupdated\n')
  assert.equal(second.split(BLOCK_START).length, 2)
  assert.equal(second.split(BLOCK_END).length, 2)
  assert.ok(second.includes('updated'))
  assert.equal(second.includes('## Checked by Search Fragments\n\n') || second.includes('updated'), true)
})

test('stripVerdictBlock leaves the original note body', () => {
  const original = '# Note\n\nMarie Curie won two Nobel Prizes.\n'
  const wrapped = upsertVerdictBlock(original, '## Checked by Search Fragments\nold\n')
  const stripped = stripVerdictBlock(wrapped)
  assert.ok(stripped.includes('Marie Curie won two Nobel Prizes.'))
  assert.equal(stripped.includes(BLOCK_START), false)
})
