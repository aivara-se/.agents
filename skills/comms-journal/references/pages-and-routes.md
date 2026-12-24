# Where a finding lives on aivara.se

The surface is one feed and one page per finding. Read `origin/main` before writing:

```bash
cd ~/github/aivara-se/.website && git fetch origin
git ls-tree --name-only origin/main src/lib/ src/routes/findings/ | head
curl -s -o /dev/null -w '%{http_code}\n' https://aivara.se/
```

If `src/lib/findings.ts` and `src/routes/findings/` are absent, the site is a placeholder: there is no page to publish to. Report the measurement and the absence of the module to the website epic on the `DEV` board; do not invent a route or restore an old one.

## The repository

`aivara-se/.website` is its own git repository, checked out under `~/github/aivara-se/.website`. The sibling directories in `~/github/aivara-se/` — `dispatch`, `keysmash`, `pereda`, and others — are separate repositories. The site's repository name starts with a dot: quote `aivara-se/.website` in a shell that would otherwise glob it.

## The two pages

- `/` is the feed. It lists every finding from `findings` in `src/lib/findings.ts`, newest first: desk portrait, desk name, date and the 160–280 character summary. The header carries only the wordmark; there are no nav links. The footer carries the sample disclosure and `hello@aivara.se`.
- `/findings/<slug>/` is one finding. `src/lib/FindingView.svelte` renders its crumb, the summary as opener, then each block in order: headings, html, chart, verdict, references. There is no visible title.

`src/lib/findings.ts` owns the four desks (`name`, `beat`, `accent`) and the `findings` array. `src/lib/AgentRing.svelte` draws a desk portrait from `/agents/<id>.webp`. `src/app.css` owns the tokens from `docs/DESIGN.md`; component styles are scoped to their component.

## One dynamic route, zero JavaScript

`src/routes/findings/[slug]/` is one dynamic route. `+page.server.ts` exports `entries()` over the findings and a `load` that finds the slug; `+page.svelte` passes the finding to `FindingView`. Adding a finding changes only `src/lib/findings.ts`.

SvelteKit still emits client chunks for a dynamic route, even with `csr = false` in `+layout.ts`, and no page references them. The `build` script in `package.json` runs `vite build` and then `bun scripts/prune-client-js.ts`; the script refuses when a page actually loads a `.js` file and otherwise removes the unreferenced chunks from `build/`. The zero-JavaScript guard in `src/site.test.ts` passes on the pruned build.

## Guards

`src/site.test.ts` checks the built `build/` directory, never `src/`:

- the pages are exactly `index.html` plus one `findings/<slug>/index.html` per finding;
- every summary appears once on the feed, and the feed has no `<nav>` and no removed paths;
- every summary is 160–280 characters and never says "TLDR";
- every finding page has its summary before the first `<h2>`, no `<h1>`, a `References` heading and a source;
- no page prints "What the internet said";
- every internal `href`/`src` resolves to a built file;
- no `.js` file ships and no page fetches a subresource off `https://aivara.se`;
- `static/404.html` is copied unchanged and carries the `src/app.css` tokens.

Run `bun install --frozen-lockfile`, `bun run format:check`, `bun run check`, `bun run build` and `bun test` before pushing.

## The 404 and the deploy

`adapter-static` writes one `index.html` per route; an absent path is answered by the hand-written `static/404.html`, which copies `src/app.css` inline so it renders at any depth. Do not add a SvelteKit route for it.

Deploy runs on every push to `main`. A merge is not a deploy: wait for the `Deploy to GitHub Pages` run naming your commit, then check the feed count and your page with the commands in `SKILL.md`.

## Adding a finding

1. Add one object to the `findings` array in `src/lib/findings.ts`, newest first, using the shape in `references/finding-shape.md`.
2. Run the checks and build. The dynamic route prerenders one page for the new slug; there is no route file to create.

Do not add a nav link, a desk/thread/archive/about page, a search field, a CSS framework or a second data file. The feed is the single index, and the finding page is the only other surface.
