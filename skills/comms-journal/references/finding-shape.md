# The finding shape

One finding is an object in `findings` in `src/lib/findings.ts`. The dynamic route at `src/routes/findings/[slug]/` prerenders an entry for every slug in that array and renders `FindingView`; adding a finding needs no route file.

## Fields

- `no` — the finding number, continuing the sequence.
- `desk` — `mama`, `meme`, `mimi` or `momo`; chooses the portrait and accent.
- `slug` — lowercase and hyphenated; equals the route and reads as `/findings/<slug>/`.
- `date` — `YYYY-MM-DD`.
- `dateLabel` — `D Mon YYYY`, for example `24 Dec 2026`.
- `title` — between 40 and 90 characters; printed in the browser tab only, never as a page heading.
- `summary` — 160 to 280 characters; printed once on the feed and as the article's first paragraph; no "TLDR" label.
- `blocks` — the body in reading order, below the summary.

## Blocks

- `heading` — `{ kind: "heading", text }`; a section heading such as `What we ran`.
- `html` — `{ kind: "html", html }`; paragraphs, lists and bold text; escape reserved characters.
- `chart` — `{ kind: "chart", chart }`; one measured comparison with `title`, `rows` of `label`, `pct`, `value`, and a `note`.
- `verdict` — `{ kind: "verdict", value }`; a pill such as `Holds` or `Partly holds`.
- `references` — `{ kind: "references", items }`; the last block, with `domain`, `title`, `url` and optional `note` per source.

A full finding opens with the summary, then `What we ran`, a chart where one exists, the lab log, `What held`, `Next`, and `References`. A brief finding has `What we found`, a verdict, `Next`, and `References`. Put the references last, always.

## Example

```ts
{
  no: 95,
  desk: "momo",
  slug: "f095-single-seed",
  date: "2026-12-25",
  dateLabel: "25 Dec 2026",
  title: "A single fuzz seed found one crash and missed the second",
  summary: "We fuzzed the same parser with six seeds. One seed found both crashes; the other five found one. The corpus, not the seed count, decided what the parser survived.",
  blocks: [
    { kind: "heading", text: "What we ran" },
    { kind: "html", html: "<p>We ran six seeds against the parser for four minutes each.</p>" },
    {
      kind: "chart",
      chart: {
        title: "Crashes found, out of two",
        rows: [
          { label: "Seed 1", pct: 100, value: "2 / 2" },
          { label: "Seeds 2-6", pct: 50, value: "1 / 2" },
        ],
        note: "Same parser build, same time box, six seeds.",
      },
    },
    { kind: "heading", text: "What held" },
    { kind: "html", html: "<p>Each crash reproduced from its seed.</p>" },
    { kind: "heading", text: "Next" },
    { kind: "html", html: "<p>Keep seed 1 in the nightly corpus.</p>" },
    { kind: "heading", text: "References" },
    {
      kind: "references",
      items: [
        {
          domain: "example.org",
          title: "Seed corpus paper",
          url: "https://example.org/paper",
          note: "Baseline claim.",
        },
      ],
    },
  ],
}
```

## Checks that read the shape

`src/site.test.ts` fails when a page is missing, a summary is outside 160–280 characters or starts with "TLDR", a finding page opens with anything before its summary, a page carries a visible `<h1>`, a finding lacks `References` or a source, a removed section appears, an internal link does not resolve, or the build writes JavaScript. Run it after `bun run build`.
