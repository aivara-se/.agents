#!/usr/bin/env bun
/**
 * Read and create Jira issues in project DEV.
 *
 *   bun run jira_issue.ts mine
 *   bun run jira_issue.ts show DEV-9
 *   bun run jira_issue.ts transitions DEV-9
 *   bun run jira_issue.ts move DEV-9 "In Progress"
 *   bun run jira_issue.ts create --type Task --summary "..." --body "..." \
 *     --assignee MaMa --parent DEV-3 --label area:site
 *
 * Descriptions go out as Atlassian Document Format. The API rejects a plain
 * string, which is the most common way a create call fails, so `--body` plain
 * text is converted here: a blank line separates paragraphs, and a run of lines
 * beginning with "- " becomes one bullet list.
 */

import { existsSync, readFileSync } from "node:fs";

const envPath = process.env.JIRA_ENV ?? "/root/.secrets/jira.env";

function loadEnv(path: string): Record<string, string> {
  if (!existsSync(path)) throw new Error(`${path} is missing`);
  const values: Record<string, string> = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const at = trimmed.indexOf("=");
    values[trimmed.slice(0, at).trim()] = trimmed
      .slice(at + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
  }
  return values;
}

const env = loadEnv(envPath);
const base = env.JIRA_URL.replace(/\/$/, "");
const auth = Buffer.from(`${env.JIRA_USERNAME}:${env.JIRA_API_TOKEN}`).toString(
  "base64",
);

type Json = Record<string, unknown>;

async function call(
  path: string,
  init: {
    method?: string;
    body?: Json;
    params?: Record<string, string | number>;
  } = {},
): Promise<{ status: number; body: Json }> {
  const url = new URL(base + path);
  for (const [key, value] of Object.entries(init.params ?? {})) {
    url.searchParams.set(key, String(value));
  }
  const response = await fetch(url, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Basic ${auth}`,
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : {} };
}

/** Plain text to an ADF document: paragraphs plus "- " bullet lists. */
function adf(text: string): Json {
  const content: Json[] = [];
  let bullets: string[] = [];

  const flush = () => {
    if (!bullets.length) return;
    content.push({
      type: "bulletList",
      content: bullets.map((item) => ({
        type: "listItem",
        content: [
          { type: "paragraph", content: [{ type: "text", text: item }] },
        ],
      })),
    });
    bullets = [];
  };

  for (const block of text.split(/\n{2,}/)) {
    const lines = block.split("\n").filter((line) => line.trim());
    if (
      lines.length &&
      lines.every((line) => line.trimStart().startsWith("- "))
    ) {
      bullets.push(...lines.map((line) => line.trimStart().slice(2)));
      continue;
    }
    flush();
    content.push({
      type: "paragraph",
      content: [{ type: "text", text: lines.join("\n") }],
    });
  }
  flush();
  return { type: "doc", version: 1, content };
}

async function accounts(): Promise<Record<string, string>> {
  const { body } = await call("/rest/api/3/user/assignable/search", {
    params: { project: "DEV", maxResults: 50 },
  });
  const found: Record<string, string> = {};
  for (const user of (body as unknown as Json[]) ?? []) {
    const entry = user as {
      displayName?: string;
      accountId?: string;
      active?: boolean;
    };
    if (entry.active && entry.displayName && entry.accountId) {
      found[entry.displayName.toLowerCase()] = entry.accountId;
    }
  }
  return found;
}

function parseArgs(argv: string[]) {
  const [command, ...rest] = argv;
  const flags: Record<string, string[]> = {};
  const positional: string[] = [];
  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const value = rest[i + 1]?.startsWith("--") ? "" : (rest[++i] ?? "");
      (flags[key] ??= []).push(value);
    } else {
      positional.push(token);
    }
  }
  return { command, flags, positional };
}

const { command, flags, positional } = parseArgs(process.argv.slice(2));
const one = (name: string) => flags[name]?.[0];

switch (command) {
  case "users": {
    for (const [display, id] of Object.entries(await accounts()).sort()) {
      console.log(`${display.padEnd(20)} ${id}`);
    }
    break;
  }
  case "mine": {
    const { body } = await call("/rest/api/3/search/jql", {
      params: {
        jql: "project = DEV AND assignee = currentUser() AND status != Done ORDER BY key",
        maxResults: 50,
        fields: "summary,status,parent",
      },
    });
    const issues = (body.issues as Json[]) ?? [];
    for (const issue of issues) {
      const fields = issue.fields as Json;
      const status = (fields.status as Json).name as string;
      const parent = (fields.parent as Json | undefined)?.key ?? "-";
      console.log(
        `${String(issue.key).padEnd(8)} [${status.padEnd(11)}] ${String(parent).padEnd(7)} ${fields.summary}`,
      );
    }
    console.log(`-- ${issues.length} open assigned to you`);
    break;
  }
  case "show": {
    const { body } = await call(`/rest/api/3/issue/${positional[0]}`, {
      params: { fields: "summary,status,assignee,parent,issuetype,labels" },
    });
    const fields = body.fields as Json;
    console.log(
      `${positional[0]}  ${(fields.issuetype as Json).name}  [${(fields.status as Json).name}]`,
    );
    console.log(`  summary:  ${fields.summary}`);
    console.log(
      `  assignee: ${(fields.assignee as Json | null)?.displayName ?? "-"}`,
    );
    console.log(
      `  parent:   ${(fields.parent as Json | undefined)?.key ?? "-"}`,
    );
    console.log(
      `  labels:   ${((fields.labels as string[]) ?? []).join(", ") || "-"}`,
    );
    break;
  }
  case "transitions": {
    const { body } = await call(
      `/rest/api/3/issue/${positional[0]}/transitions`,
    );
    for (const transition of (body.transitions as Json[]) ?? []) {
      console.log(`${String(transition.id).padEnd(4)} ${transition.name}`);
    }
    break;
  }
  case "move": {
    const target = positional[1];
    const { body } = await call(
      `/rest/api/3/issue/${positional[0]}/transitions`,
    );
    const match = ((body.transitions as Json[]) ?? []).find(
      (transition) =>
        String(transition.name).toLowerCase() === target?.toLowerCase(),
    );
    if (!match) {
      const names = ((body.transitions as Json[]) ?? [])
        .map((t) => t.name)
        .join(", ");
      throw new Error(
        `no transition named ${JSON.stringify(target)}; available: ${names}`,
      );
    }
    const answered = await call(
      `/rest/api/3/issue/${positional[0]}/transitions`,
      {
        method: "POST",
        body: { transition: { id: match.id } },
      },
    );
    console.log(
      answered.status < 300
        ? `${positional[0]} -> ${target}`
        : JSON.stringify(answered.body).slice(0, 300),
    );
    if (answered.status >= 300) process.exit(1);
    break;
  }
  case "create": {
    const fields: Json = {
      project: { key: "DEV" },
      issuetype: { name: one("type") ?? "Task" },
      summary: one("summary"),
    };
    if (one("body")) fields.description = adf(one("body") as string);
    if (one("parent")) fields.parent = { key: one("parent") };
    if (flags.label?.length) fields.labels = flags.label;
    if (one("assignee")) {
      const id = (await accounts())[(one("assignee") as string).toLowerCase()];
      if (!id)
        throw new Error(`no assignable account named ${one("assignee")}`);
      fields.assignee = { id };
    }
    const answered = await call("/rest/api/3/issue", {
      method: "POST",
      body: { fields },
    });
    if (answered.status >= 300) {
      console.error(JSON.stringify(answered.body).slice(0, 600));
      process.exit(1);
    }
    console.log(answered.body.key);
    break;
  }
  default:
    console.error(
      "usage: jira_issue.ts mine|show|transitions|move|create|users",
    );
    process.exit(2);
}
