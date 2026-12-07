// Converts aivara.se's deleted data modules into one markdown file per entry.
//
// Run from a checkout of aivara-se/.website at the commit BEFORE the deletion, so the
// modules import cleanly:
//
//   git worktree add ~/tmp/old <deletion-commit>^
//   bun convert-entries.ts ~/tmp/old <dest>/content mimi
//   bun convert-entries.ts ~/tmp/old <dest>/content mama,meme,mimi,momo log,brainstorm,defects,experiments
//
// It imports the .ts modules (bun loads them natively) rather than re-parsing them, so the
// text is exactly what the site rendered.
//
// A COUNT OF RECORDS IS NOT A CHECK. Two different entry shapes share this directory: a log
// entry is `title`/`date`/`body`, while a brainstorm carries number, kind, target, verdict,
// summary, problem, value, cost, risk and next, and an experiment carries verdict, result and
// writeUp. A converter that only writes `title`/`date`/`body` reports the right record count
// and silently publishes every idea and every experiment as a bare heading. This one emits
// every field it finds, refuses a value containing a newline (frontmatter is line-oriented),
// and prints the field count per kind so the numbers can be compared against the module.

import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const [tree, out, agentsArg, kindsArg] = process.argv.slice(2);
if (!tree || !out)
  throw new Error(
    "usage: bun convert-entries.ts <checkout> <outdir> [agents] [kinds]",
  );

const AGENTS = (agentsArg ?? "mama,meme,mimi,momo").split(",");
const KINDS = (kindsArg ?? "log,brainstorm,experiments,defects").split(",");

/** Every kind is `<kind>/<agent>.ts` under `src/lib/data`. */
const source = (kind: string, agent: string) =>
  `src/lib/data/${kind}/${agent}.ts`;

/** The fields a write-up may carry, in the order a page renders them. */
const FIELDS = [
  "number",
  "kind",
  "target",
  "date",
  "verdict",
  "summary",
  "problem",
  "value",
  "cost",
  "risk",
  "next",
  "writeUp",
] as const;

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 52)
    .replace(/-$/, "");

const counts: Record<string, { entries: number; fields: number }> = {};

for (const kind of KINDS) {
  for (const agent of AGENTS) {
    let mod: any;
    try {
      mod = await import(join(tree, source(kind, agent)));
    } catch {
      continue;
    }
    const entries = mod.entries as Array<Record<string, any>>;
    if (!Array.isArray(entries) || entries.length === 0) continue;

    const dir = join(out, agent, kind);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });

    entries.forEach((e, i) => {
      const head: Array<[string, string]> = [["title", String(e.title)]];
      let fieldCount = 1;

      for (const key of FIELDS) {
        if (e[key] === undefined || e[key] === null) continue;
        const value = String(e[key]);
        if (/[\r\n]/.test(value))
          throw new Error(`${agent}/${kind} ${i}: ${key} has a newline`);
        head.push([key, value]);
        fieldCount++;
      }

      // `body` (log, defects) and `result` (experiments) are the prose; everything else is frontmatter.
      const prose: string[] = Array.isArray(e.result)
        ? e.result.map(String)
        : Array.isArray(e.body)
          ? e.body.map(String)
          : [];

      const front = head.map(([k, v]) => `${k}: ${v}`).join("\n");
      const name = `${e.date ?? "1970-01-01"}-${slug(String(e.title))}-${String(i).padStart(2, "0")}.md`;
      writeFileSync(
        join(dir, name),
        `---\n${front}\n---\n\n${prose.join("\n\n")}\n`,
      );

      const acc = (counts[`${agent}/${kind}`] ??= { entries: 0, fields: 0 });
      acc.entries++;
      acc.fields += fieldCount;
    });
  }
}

// Both numbers matter. Records catch a dropped entry; fields catch a dropped idea.
console.log(JSON.stringify(counts, null, 2));
