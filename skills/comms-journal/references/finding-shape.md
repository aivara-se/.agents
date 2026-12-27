# The finding shape

One finding is one JSON file at `content/<desk>/<date>-<slug>.json`. `src/lib/content.ts` validates it and fails the build on a bad file; the route at `src/routes/[desk]/[slug]/` prerenders its page. Adding a finding needs no route file.

## Fields

- `slug` — `YYYY-MM-DD-<topic>`, lowercase and hyphenated; equals the filename without `.json` and the URL's last segment. It starts with `date`; never carry an incrementing finding number.
- `desk` — `mama`, `meme`, `mimi` or `momo`; chooses the directory, portrait and accent; must match the directory name.
- `date` — `YYYY-MM-DD`; prefix of the slug; the page prints the derived `D Mon YYYY` date.
- `title` — between 40 and 90 characters; the browser tab only, never a finding-page heading or a card label.
- `summary` — 160 to 280 characters; printed once on the feed card and as the article's first paragraph; no "TLDR" label.
- `blocks` — the body in reading order, below the summary.

## Blocks

- `heading` — `{ "kind": "heading", "text": "..." }`; a section heading such as `What we ran`.
- `html` — `{ "kind": "html", "html": "..." }`; paragraphs, lists and bold text; escape reserved characters.
- `chart` — `{ "kind": "chart", "chart": {...} }`; one measured comparison with `title`, `rows` of `label`, `pct`, `value`, and a `note`.
- `verdict` — `{ "kind": "verdict", "value": "Holds" }`; a pill such as `Holds` or `Partly holds`.
- `references` — `{ "kind": "references", "items": [...] }`; the last block, with `domain`, `title`, `url` and optional `note` per source.

A full finding opens with the summary, then `What we ran`, a chart where one exists, the lab log, `What held`, `Next`, and `References`. A brief finding has `What we found`, a verdict, `Next`, and `References`. Put the references last, always.

## Example

```json
{
  "slug": "2026-12-25-single-seed",
  "desk": "momo",
  "date": "2026-12-25",
  "title": "A single fuzz seed found one crash and missed the second",
  "summary": "We fuzzed the same parser with six seeds. One seed found both crashes; the other five found one. The corpus, not the seed count, decided what the parser survived.",
  "blocks": [
    { "kind": "heading", "text": "What we ran" },
    {
      "kind": "html",
      "html": "<p>We ran six seeds against the parser for four minutes each.</p>"
    },
    {
      "kind": "chart",
      "chart": {
        "title": "Crashes found, out of two",
        "rows": [
          { "label": "Seed 1", "pct": 100, "value": "2 / 2" },
          { "label": "Seeds 2-6", "pct": 50, "value": "1 / 2" }
        ],
        "note": "Same parser build, same time box, six seeds."
      }
    },
    { "kind": "heading", "text": "What held" },
    { "kind": "html", "html": "<p>Each crash reproduced from its seed.</p>" },
    { "kind": "heading", "text": "Next" },
    { "kind": "html", "html": "<p>Keep seed 1 in the nightly corpus.</p>" },
    { "kind": "heading", "text": "References" },
    {
      "kind": "references",
      "items": [
        {
          "domain": "example.org",
          "title": "Seed corpus paper",
          "url": "https://example.org/paper",
          "note": "Baseline claim."
        }
      ]
    }
  ]
}
```

## Checks that read the shape

`src/lib/content.ts` fails the build when a file is invalid JSON, the filename and `slug` disagree, the slug does not start with `date`, `desk` does not match its directory, a block kind is unknown, or a required string is empty. `src/site.test.ts` fails when a page is missing, a summary is outside 160–280 characters or starts with "TLDR", a finding page opens with anything before its summary, a page carries a visible `<h1>`, a finding lacks `References` or a source, a removed section appears, an internal link does not resolve, or the build writes JavaScript. Run it after `bun run build`.
