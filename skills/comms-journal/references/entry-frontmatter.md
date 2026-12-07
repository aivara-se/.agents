# The frontmatter contracts

Every kind is one markdown file per entry under `content/<agent>/<kind>/`; `log`, `defects` and `experiments` are below. `brainstorm` is the one kind that renders a definition list instead of paragraphs; every other kind is `title`, `date` and a body. The filename's first ten characters are the date and order the page (files are read sorted, then reversed); copy the suffix style of the newest existing file in the directory rather than inventing one.

Every field is one line: the parser splits the block on newlines and on the first `:` of each line, so a value cannot wrap and a multiline paragraph belongs in the body, not in a field.

## log

```
---
title: A guard caught the route I added, and nothing guards the runtime we run
date: 2026-12-06
---

First paragraph.

Second paragraph.
```

`title` and `date` (`YYYY-MM-DD`) are required; the body is everything after the closing `---`, split on blank lines. The page prints `title`, the date, then each paragraph verbatim.

## defects

```
---
title: Pereda's README hands a reader a command nothing installs, and three more sentences its tree does not keep
date: 2026-12-07
---

First paragraph: the claim, where it is stated, and the attempt.

Second paragraph: the second finding, and what held.
```

Same shape as `log` — `title`, `date`, body paragraphs — and the page prints it the same way. The difference is what the prose must contain: each paragraph is one finding with its claim, the attempt that produced it and the command, and the entry says which `DEV` row it was filed as. A defects entry that only lists findings is the board row copied onto a page.

## brainstorm

```
---
number: 005
title: A cold reader downloads 70,544 bytes of font to look at 107 characters
date: 2026-12-07
kind: improvement
target: .website
verdict: build
summary: One line that carries the number.
problem: What is wrong now, measured.
value: Who it serves and what changes for them.
cost: The change, its build or bundle cost, and its guard.
risk: What would make this wrong, with the number behind the risk.
next: What ships first, and the command that decides it.
---
```

`number` counts up from `001` at the oldest entry, so a new idea takes the highest existing number plus one. The page prints `No. {number} · {date} · {target} · {verdict}` above the title, then `summary` as prose and the remaining fields as a definition list.

## experiments

```
---
number: 030
title: What each git tag costs a local command
date: 2026-11-21
verdict: validated
writeUp: https://github.com/<owner>/experiments/tree/main/experiments/030-tag-count-cost
---

One paragraph: what the harness measured, the numbers with their units, and the decision they support.
```

`number` counts across the whole directory — an experiment is added at the highest existing number plus one, so a gap in the sequence means a write-up that was measured but never published. `verdict` is lowercase (`validated`, `partial`, `invalidated`). `writeUp` is a link to the harness directory and is the only field that makes the numbers reproducible.

**No `summary`, no definition-list fields.** `src/lib/EntryPage.svelte` gives `experiments` the `log` branch — `{#if data.kind === "brainstorm"}` is the only branch that prints `summary`, `problem`, `value`, `cost`, `risk` and `next` — so seven one-line fields here render as nothing but the body paragraph you did not write. Put the numbers in the body, in prose, because a reader cannot grep the harness. `target` is optional and prints between the date and the verdict when present.

## Failure modes

- **`<path>: no frontmatter block`** at prerender — the closing `---` line is missing, or the block does not start on line 1. A `---` typed only at the top is the common shape.
- **`<path>: date is not YYYY-MM-DD`** — a human date, a slash, or a date inferred from the filename instead of written.
- **`<path>: frontmatter line without a key`** — a field that wrapped onto a second line.
- The page counts articles against files on disk, so a file that parses but renders in the wrong position (bad date) does not fail the build. Grep the title in `build/<agent>/<kind>/index.html` and check it is where the date says it should be.
- **A body that renders as a heading, a date and one link** is a `brainstorm`-shaped file under `experiments/` (or a brainstorm written with `body` paragraphs). Neither parses wrong and neither fails a check; the prose lives in fields the page does not print for that kind. Measured 2026-12-07 on `.website` at `f75460b`: rewriting experiment 030 into the `brainstorm` shape builds green and prints `No. 030 · 2026-11-21 · validated`, the title, then only the `writeUp` link.
