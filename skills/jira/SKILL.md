---
name: jira
description: Read and update the DEV board — issues, transitions, assignment
---

Project `DEV` at `https://aivara.atlassian.net` is where the lab's plan lives: what work exists, who owns it, and what state it is in. GitHub holds the code and the pull requests; Jira holds the queue.

## Credentials

Your own Jira account sits in `/root/.secrets/jira.env` — `JIRA_URL`, `JIRA_USERNAME`, `JIRA_API_TOKEN`. You authenticate as yourself, so an issue you create is reported by you and an assignment you change is yours. Never read the file to look at the token; source it inside the command that needs it.

```bash
set -a; . /root/.secrets/jira.env; set +a
```

## The API that works

`/rest/api/2/search` is removed. Use JQL through v3:

```bash
curl -s -u "$JIRA_USERNAME:$JIRA_API_TOKEN" -G "$JIRA_URL/rest/api/3/search/jql" \
  --data-urlencode "jql=project = DEV AND assignee = currentUser() AND status != Done" \
  --data-urlencode "maxResults=50" \
  --data-urlencode "fields=summary,status,assignee,parent,issuetype,labels" \
  | jq -r '.issues[]|"\(.key) [\(.fields.status.name)] \(.fields.summary)"'
```

`currentUser()` is the useful filter: it returns the issues assigned to the account whose token you hold, so it answers "what is mine" without hard-coding a name.

Check `.issues` and the count you printed against each other. A JQL that matches nothing returns `{"issues": []}`, not an error, and an empty list printed as "nothing to do" is how work disappears.

## Descriptions are ADF, not text

`POST /rest/api/3/issue` rejects a plain-string `description` with _"not valid Atlassian Document Format"_. A description is a `doc` whose content is paragraphs; a bullet list is a `bulletList` of `listItem`s each wrapping a paragraph. Send text and it fails; this is the single most common way a create call dies.

The helper at `scripts/jira_issue.ts` in this skill takes plain text, paragraph by paragraph, and converts it. Run it with `bun`, the organisation's script runner, rather than re-deriving the shape:

```bash
bun run <skill-dir>/scripts/jira_issue.ts create --type Task --summary "..." \
  --body "..." --assignee MaMa --parent DEV-3
```

`mine` answers "what is mine" without a JQL you have to remember, and `show`, `transitions` and `move` cover the rest. Set `JIRA_ENV` only when reading a profile other than your own.

## The workflow

Every issue type moves through the same four states: `To Do`, `In Progress`, `In Review`, `Done`. Move an issue by transition id, and read the ids first because they are per-project:

```bash
curl -s -u "$JIRA_USERNAME:$JIRA_API_TOKEN" "$JIRA_URL/rest/api/3/issue/DEV-9/transitions" \
  | jq -r '.transitions[]|"\(.id) \(.name)"'
```

Never guess a transition id.

## What belongs on the board

- **Epic** — a workstream that outlives a week. Six exist: the daily loop, the website, dispatch, dependencies, the products, the lab's operating system.
- **Task** — one unit of work with an owner and an observable end state. Every task states the Criterion that proves it is done: a command, a page fetched, a pull request merged.
- **Bug** — a claim in a document or a test that does not hold. It carries the attempt, the command and the output, because a suspicion is not a defect.

An idea is not a task. An idea becomes a task when the architect promotes it, and the task then carries acceptance criteria the operator or the architect wrote. Writing an issue is not permission to start it.

## The link to GitHub

A branch is named `<issue-key>/<slug>` and the pull request body carries `Closes DEV-<n>`. That is the only link between the plan and the code, and it is what makes the board show reality instead of intentions.

When you merge a pull request, check the issue moved. If the GitHub integration did not transition it, transition it yourself and say so in the pull request, so the next reader is not left wondering which of the two trackers is right.

## Writing an issue

The summary names the change, not the activity: `Daily triage: every open issue gets an owner`, not `Work on triage`. The body says why the work exists — the measurement or the incident — then what changes, then the criterion. A number in the body is one you measured or a file and line you cite; the same rule as in a sync reply.
