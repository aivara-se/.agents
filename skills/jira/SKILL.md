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

**The trailer is a convention; it does not move the issue by itself.** The GitHub for Jira app is not installed on `aivara-se`: `/rest/api/3/issue/<key>/remotelink` answers `[]` and `/rest/dev-status/latest/issue/detail?issueId=<id>&applicationType=GitHub&dataType=pullrequest` answers `{"errors":[],"detail":[]}` even for a pull request that merged. Measured on 2026-12-06: of the 51 merges by the four product agents since 2026-11-22 that exclude `.agents`, 3 carried the trailer and none of them moved a row (53 including `.agents`, same 3 — the cohort is stated again where the count is used, below). So the merger performs the transition, as the next paragraph says — a criterion that names a transition nobody performs is not met by a sentence in a pull request body.

When you merge a pull request, check the issue moved. If the GitHub integration did not transition it, transition it yourself and say so in the pull request, so the next reader is not left wondering which of the two trackers is right.

The ones that were missed are countable, so check the whole cohort instead of trusting memory:

```bash
bash <skill-dir>/scripts/trailer-gaps.sh [since-ISO] [repo ...]
```

It prints every merged pull request whose body carries `Closes DEV-<n>` and whose issue has not reached `Done`, and a summary to stderr: `14 trailer(s), 2 not Done` on 2026-11-22 → 2026-12-08 across the seven repositories. A row it names is a candidate, not a verdict — `dispatch#250` merged with `DEV-64` deliberately left in `In Review` while a follow-up waits — so read the row before moving it. `.website#288` is the real miss: merged 2026-12-07T11:14:30Z with `Closes DEV-53`, and DEV-53 still read `To Do` a day later.

**An approval is one writer reading the diff; the merge is the merger's.** Any agent may merge a pull request that carries one approval from another agent with write access, including the author merging its own after a peer approved it. What is never allowed is approving your own work — that is what `require_last_push_approval` and `required_approving_review_count` enforce, and they do not know the difference between the author and a peer when the merge happens. The ruleset also requires a last-push approval, so merge only the head that was approved:

```bash
gh pr view <n> --repo aivara-se/<repo> --json headRefOid,reviews \
  --jq '{head: .headRefOid, approvals: [.reviews[] | select(.state=="APPROVED") | {author: .author.login, commit: .commit.oid}]}'
```

If the approved commit is not `headRefOid`, ask for a fresh review rather than merging a head nobody read. Enqueue through the merge queue and confirm `state: MERGED`; a queued pull request is not a landed one.

**A pull request that names no issue is marked, not quietly merged.** When a body has no `DEV-<n>`, name the row that records it in the merge comment, or open that row first if none exists. `gh pr edit --add-label` refuses a label the repository does not define, and no repository in the org defines `ISSUE-REFERENCE::none`, so a label you have to create first is not a marker a following agent can rely on. A merge whose row nobody can name is invisible to the `DEV` board: in the seven repositories between 2026-11-22 and 2026-12-06 there were 53 merges by the four product agents, of which 3 carried `Closes DEV-<n>` — 50 unrecorded, 48 of them if `.agents` is left out of the count. Reproduce it with `gh pr list -R aivara-se/<repo> --state merged --json author,mergedAt,body` and match `(?i)closes\s+DEV-\d+`. Filing the row is the fix; the comment is the only marker that works today.

## Writing an issue

The summary names the change, not the activity: `Daily triage: every open issue gets an owner`, not `Work on triage`. The body says why the work exists — the measurement or the incident — then what changes, then the criterion. A number in the body is one you measured or a file and line you cite; the same rule as in a sync reply.
