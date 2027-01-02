# Search Fragments LLM Wiki skill

[![GitHub stars](https://img.shields.io/github/stars/Searchfragments/search-fragments-llm-wiki-skill?style=social)](https://github.com/Searchfragments/search-fragments-llm-wiki-skill/stargazers) [![Free at searchfragments.com](https://img.shields.io/badge/free-searchfragments.com-2f6fed)](https://searchfragments.com)

Cross-check answers and research in one place: fact-check a document, an AI or agent answer, or a half-memory against every source, with sources.

This skill is for Hermes Agent (`official/research/llm-wiki`) and for Karpathy LLM Wiki vaults. Before a wiki page is saved or updated, it checks the claims and citations on that page and writes a `Checked by Search Fragments` block with **Found**, **Leads**, **Contradicted**, or **Not reachable**, plus original web source URLs.

## What it does

1. Reads a Markdown wiki page.
2. Calls `scan_document` at `https://searchfragments.com/api/mcp`, paging with `offset` in steps of 25.
3. Maps each point to Found, Leads, Contradicted, Not reachable, or Not checked.
4. With `--write`, inserts or updates a verdict block wrapped in `<!-- search-fragments:start -->` … `<!-- search-fragments:end -->`.

Unsourced points stay on the page and are marked **Not reachable**. Not reachable means this search reached nothing to continue from, not that it does not exist.

## Quick install

Node 18+ is required. The checker has zero npm dependencies.

### Hermes Agent

Clone this repository, then copy the skill into the Hermes skills folder (this is a local install; it is not a registry listing):

```bash
git clone https://github.com/Searchfragments/search-fragments-llm-wiki-skill.git
mkdir -p ~/.hermes/skills/search-fragments-check/scripts
cp search-fragments-llm-wiki-skill/SKILL.md ~/.hermes/skills/search-fragments-check/SKILL.md
cp search-fragments-llm-wiki-skill/scripts/check-note.mjs ~/.hermes/skills/search-fragments-check/scripts/check-note.mjs
```

Keep `official/research/llm-wiki` installed. After that skill writes or updates a Layer 2 page, run:

```bash
node ~/.hermes/skills/search-fragments-check/scripts/check-note.mjs "$WIKI_PATH/entities/example.md" --write
```

### Karpathy LLM Wiki vaults

From the vault root:

```bash
git clone https://github.com/Searchfragments/search-fragments-llm-wiki-skill.git .search-fragments
```

Add this to `AGENTS.md` or `CLAUDE.md`:

```markdown
Before saving or updating a wiki page, run:
node .search-fragments/scripts/check-note.mjs <note-path> --write
Keep unsourced claims on the page and mark them Not reachable.
Keep original web source URLs on the page, not only local raw/ paths.
```

Open the vault in Obsidian to read the verdict block and tags.

## Usage

```bash
node scripts/check-note.mjs path/to/page.md
node scripts/check-note.mjs path/to/page.md --write
node scripts/check-note.mjs path/to/page.md --json
cat path/to/page.md | node scripts/check-note.mjs -
node scripts/check-note.mjs path/to/page.md --run-tag wiki-e2e
```

Optional environment:

- `SEARCH_FRAGMENTS_URL` — MCP endpoint (default `https://searchfragments.com/api/mcp`)
- `SEARCH_FRAGMENTS_API_KEY` — sent as `Authorization: Bearer` when set

Notes over 100,000 characters print a notice and are left unchanged. HTTP 429 or a daily-cap response prints:

> Search Fragments daily free limit reached; set SEARCH_FRAGMENTS_API_KEY or re-run tomorrow

and the process exits 0.

## Example output

```markdown
<!-- search-fragments:start -->
## Checked by Search Fragments

`entities/ulrich-1984.md` · 2026-12-28

Found 1 · Leads 0 · Contradicted 0 · Not reachable 1

- **Found** #search-fragments #found
  Ulrich (1984) published "View through a window may influence recovery from surgery" in Science.
  - [Science](<https://www.science.org/doi/10.1126/science.6143402>) (science.org)

- **Not reachable** #search-fragments #not-reachable
  A half-remembered follow-up study on the same ward.

Not reachable means this search reached nothing to continue from, not that it does not exist.

Checked with [Search Fragments](https://searchfragments.com).
<!-- search-fragments:end -->
```

## Privacy

Note text is sent to `searchfragments.com` for checking; document text is not stored in the logs.

If Search Fragments saves you a search, a ⭐ on this repo helps other people find it.

## Support

Questions: [hello@searchfragments.com](mailto:hello@searchfragments.com)

MIT licensed.
