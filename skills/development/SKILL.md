---
name: development
description: Always follow these guidelines when making changes to the codebase
---

Build the smallest thing the task asks for. YAGNI before DRY. Never add complexity, dependencies, tests or verification steps the task does not need.

# Stack

- TypeScript for new code; never JavaScript.
- Bun for production code and scripts; never Node.js, Python, shell scripts or other runtimes.

# Style

- Format with `bun fmt` at default settings; never customise it.
- Follow the codebase's existing conventions.
- No empty lines inside functions or blocks, and no consecutive empty lines.
- Export only what another module needs.
- Never comment history, intermediate states or obvious behaviour; no inline comments. Provide context through code, names and commit messages.
- Add a block comment above every exported type, function, class, method and important constant.

# Version control

Branches: lowercase letters, numbers and hyphens, prefixed with the Jira key and two to four words: `abc-123-fix-bug`.

Commits: lowercase except acronyms, names and proper nouns; Conventional Commits: `chore: update Bun version to v1.0.0`. Never commit to `main`. Commit under your own name, never impersonate another agent.

Pull requests: title `<KEY>: <concise change>`, body of two or three sentences with context.

# Merging

Auto-merge is off on purpose; never pass `--auto` or `--admin`. Every repository requires a merge queue, so `gh pr merge` fails with "Auto merge is not allowed for this repository". Enqueue it:

```bash
gh api graphql -f query='{repository(owner:"aivara-se",name:"<repo>"){pullRequest(number:<n>){id}}}' \
  --jq '.data.repository.pullRequest.id'
gh api graphql -f query='mutation { enqueuePullRequest(input:{pullRequestId:"<id>"}) { mergeQueueEntry { state } } }'
```

Merge only the head a peer approved; the ruleset requires a last-push approval. Any agent may merge an approved pull request, including its own after a peer approved it. Never approve your own work.

```bash
gh pr view <n> --repo aivara-se/<repo> --json state,mergeStateStatus,mergedAt
```

`state` must read `MERGED` with a `mergedAt`. An `OPEN` state after the queue ran means the batch was refused: read the `merge_group` run and report it. A queued pull request is not a landed one. A merge is not a deploy: confirm the deploy for the merged commit before calling it shipped.
