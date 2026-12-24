---
name: documenting
description: Always follow these guidelines when writing or changing documents
---

Write the smallest document the task needs. Keep one fact in one place; a document that restates another is wrong even when both are true.

# Where a fact lives

`README.md` owns setup, usage and checks. An ADR owns one decision and its cost. `docs/SPEC8N.md` owns direction, behaviour and system shape. `docs/DESIGN.md` owns brand, colour, typography and spacing. The organisation's name, meaning and product-naming rule live in `aivara-se/.github/docs/BRAND.md`; cite it. No document carries history except the ADR, which keeps what it displaced.

# Writing

- Answer first: the first line is the answer, verdict or ask.
- One instruction per sentence, imperative, active voice, present tense.
- A paragraph is six sentences or less; a noun cluster is three words or less.
- One term for one item. Choose the simplest short common word.
- Never add a table that is too wide; when a cell holds a sentence, use a list instead.
- These rules bind prose; code, paths, commands and quoted output keep their form.

When a change makes a document untrue, fix it in the same change and `git grep` the tree for the old term.

# README

Every application and shared library has one at its root, with four sections in order:

- `# <Name>`: what it is and who it is for, in two sentences. No stack list.
- `## Setup`: the shortest sequence that gets it running, and anything true first.
- `## Usage`: the simplest happy case, runnable, not a complete guide.
- `## License`: MIT unless stated otherwise.

Never add a roadmap, organisation chart, ADR list or stack list. Link to the spec and the design.

# docs/SPEC8N.md

`SPEC8N` is `specification` missing its eight middle letters: one page, 500 words or less.

- `## Direction`: the operator's goal, constraints and scope, and what is deliberately later. No behaviour.
- `## Requirements`: what it is, who it serves, its behaviour and rules, the limits it must never break, and scope.
- `## Architecture`: how it works, dependencies, infrastructure and checks. Name choices, not the stack.

The spec stands alone. Cite an ADR only when the decision changes what the reader must do. Never link to the README, the design or code. No roadmap, changelog, status or version.

# docs/DESIGN.md

Every project with a UI has one, following the designmd.ai format reduced to three sections:

- `## Colours`: each token with its hex code and where it is used.
- `## Typography`: each family, size, weight and line height, with where it is used.
- `## Spacing`: the base unit and scale, with where each step is used.

Use measured values, and mark a value measured at build until it is measured on its own surface. Never signal a state by colour alone; pair it with shape, weight or a word. No components, elevation or guidelines; those live in the code.

# docs/adrs/*.md

One decision per record at `docs/adrs/NNN-<slug>.md`; read the ADR it extends or overrides first.

- Context sets out the forces and numbers; Decision picks one; Consequences say what it costs, including the cost that stays.
- Keep it to 20–40 lines. Cite measurements, not adjectives. Never write "fast" or "good".
- Stand alone: no links to a living document or code, only earlier ADRs in dependency order. Name the property, not a brand, and no version; state what the code must hold, not how the current layout works.
- Accepted records are immutable; rewrite one in review in place. Only the operator approves an edit to an accepted record.
- Quote a retired clause word for word in Consequences. An override names the clauses it replaces. A record the tree never implemented is overridden the same way, and the new record says the older never ran.
