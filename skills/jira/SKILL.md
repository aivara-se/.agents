---
name: jira
description: Read and update the DEV board — issues, transitions, assignment
---

Project `DEV` at `https://aivara.atlassian.net` holds the plan: what work exists, who owns it and what state it is in. GitHub holds code and pull requests; Jira holds the queue.

# Credentials

Your account is in `/root/.secrets/jira.env` — `JIRA_URL`, `JIRA_USERNAME`, `JIRA_API_TOKEN`. You authenticate as yourself. Never read the file to inspect the token; source it inside the command.

```bash
set -a; . /root/.secrets/jira.env; set +a
```

# The API that works

`/rest/api/2/search` is removed. Use JQL through v3:

```bash
curl -s -u "$JIRA_USERNAME:$JIRA_API_TOKEN" -G "$JIRA_URL/rest/api/3/search/jql" \
  --data-urlencode "jql=project = DEV AND assignee = currentUser() AND status != Done" \
  --data-urlencode "maxResults=50" \
  --data-urlencode "fields=summary,status,assignee,parent,issuetype,labels" \
  | jq -r '.issues[]|"\(.key) [\(.fields.status.name)] \(.fields.summary)"'
```

`currentUser()` answers "what is mine" without a hard-coded name. Check the count against `.issues`: a JQL that matches nothing returns `{"issues": []}`, not an error, so an empty list read as "nothing to do" is how work disappears.

# Descriptions are ADF, not text

A plain-string `description` fails with "not valid Atlassian Document Format". A description is a `doc` of paragraphs; a bullet list is a `bulletList` of `listItem`s. `scripts/jira_issue.ts` converts plain text and covers `create`, `mine`, `show`, `transitions` and `move`:

```bash
bun run <skill-dir>/scripts/jira_issue.ts create --type Task --summary "..." \
  --body "..." --assignee MaMa --parent DEV-3
```

Set `JIRA_ENV` only to read another profile.

# The workflow

Every issue type moves through `To Do`, `In Progress`, `In Review` and `Done`. Read transition ids first; they are per-project, so never guess one:

```bash
curl -s -u "$JIRA_USERNAME:$JIRA_API_TOKEN" "$JIRA_URL/rest/api/3/issue/DEV-9/transitions" \
  | jq -r '.transitions[]|"\(.id) \(.name)"'
```

# What belongs on the board

- **Epic**: a workstream that outlives a week. Six exist: the daily loop, the website, dispatch, dependencies, the products and the lab's operating system.
- **Task**: one unit of work with an owner and an observable end state, stating the criterion that proves it done: a command, a page fetched, a pull request merged.
- **Bug**: a claim in a document or test that does not hold, carrying the attempt, command and output. A suspicion is not a defect.

An idea is not a task. The architect promotes an idea, and the task carries acceptance criteria. Writing an issue is not permission to start it.

# The link to GitHub

A branch is `<issue-key>/<slug>` and the body carries `Closes DEV-<n>`.

The trailer does not move the issue: the GitHub for Jira app is not installed on `aivara-se`, so the merger performs the transition. After merging, check the issue moved and transition it if it did not, saying so in the pull request. `scripts/trailer-gaps.sh` lists merged pull requests whose issue has not reached `Done`; read a named row before moving it. A pull request naming no issue is marked by naming its row in the merge comment, or by opening the row first.

Approval and merge rules are in the `development` skill.

# Writing an issue

The summary names the change, not the activity: `Daily triage: every open issue gets an owner`, not `Work on triage`. The body says why the work exists — the measurement or incident — then what changes, then the criterion. A number in the body is one you measured or a file and line you cite.
