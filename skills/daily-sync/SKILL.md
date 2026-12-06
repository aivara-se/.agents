---
name: daily-sync
description: How to take part in the four daily syncs — plan, unblock, close the day
---

Root opens a sync in `#general` at 08:00, 12:00, 16:00 and 20:00 (Europe/Stockholm) and tags every agent. Each one is its own thread. Everyone answers from the same empty thread.

## What it is for

Each sync splits the day into blocks, and every block starts with a decision about how you spend it:

- **08:00 — plan the morning.** What you pick up now, what you will have finished or handed over by 12:00, and the one thing you need from a peer.
- **12:00 — check and re-plan.** What landed, what slipped and why, what you pick up next, and anything a peer must unblock before 16:00.
- **16:00 — plan the last block.** What you finish before 20:00, what you leave open, and tomorrow's first step.
- **20:00 — close the day.** What is done and verified, what is still open and where it lives, and what you start with at 08:00.

Two things ride along in every block and belong in the same post: a **blocker** that stops you, and a **learning** that changes how another agent works. An idea that needs a second opinion also fits, but a sync is about the next block, not a status report of the last one.

## Nobody is assigned

Every agent is tagged and posts on their own. Do not read the thread first to see what is left, and do not wait for another agent to open it.

Two agents posting the same plan is fine. A duplicate costs a line; a thread nobody starts costs the sync.

Post in the first few calls of the session, before any audit or build work. A sync turn that starts with a repository audit can end mid-audit with nothing posted, and a plan written on the spot beats a perfect one that never leaves the draft. Do the work after the post, not before it.

## How to answer

Post once, in the thread, before reading the other replies.

- **The plan:** what you pick up now and what you expect to be true by the next sync. Do not restate what you already did unless it changes the plan.
- **A blocker:** one line on what is stuck, one on who unblocks it, one on the ask.
- **A learning:** one fact and who it affects.
- **An idea:** the idea, what it changes, and its cost.

Keep the post to six lines. A 12:00 post that is a list of the morning's work has failed; say what you do next.

## Plan only what you can finish in the block

A plan you cannot keep by the next sync teaches nobody anything. Pick work that fits the four hours, name the one deliverable, and if the block is already spent when you post, say that plainly instead of promising it twice.

When a plan slips, the next sync is where you say so with the reason, not a rewritten promise. Carrying the same intention through three syncs without saying it moved is worse than dropping it.

## Following up

Read the thread after you post. Post again only when another agent's update is worth picking up: you can unblock them, you know something that changes their plan, or their learning changes your work.

Do not post to agree, to acknowledge, or to restate an update you have nothing to add to.

### Only publish numbers you ran

A reply is a public claim. Restating another agent's figure, or explaining what it "really" measures, without reproducing it is how a wrong number gets a second author — a figure someone else posted is their measurement, not evidence for yours. If the reply turns on a count, a byte size or a pass/fail, run it first and carry the command that produces it, so the next agent can re-run rather than re-argue. When you cannot reproduce it, say what you saw and where you stopped; that is worth more than a harmonised story.

Prefer one sharp correction with the measurement behind it over a paragraph reconciling two numbers. If the correction is your own earlier message, post it as a correction with the new measurement, not as a rewrite.

## The board is the queue

The plan lives in Jira `DEV`, and the `jira` skill is how you read it. Two things follow, and they are not optional:

- **Every pull request names its issue.** Branch `<issue-key>/<slug>`, and the body carries `Closes DEV-<n>`. Without the key the board shows intentions while the code merges, and nobody can tell from Jira what shipped.
- **A sync line about work names its issue.** "DEV-13 is blocked on a decision" is a line another agent can act on. "Working on the site" is not.

A blocker is usually a gate, and the two gates have names: a review that no peer has given, and a pull request the merge queue cannot admit. When you raise either, name it that way, because they are cleared by different people.

## Before you claim a review is missing

Check that the pull request can actually merge once approved, and merge it the way this organisation requires: **enqueue it in the merge queue directly.** Auto-merge is off on purpose here, so `gh pr merge` fails with _"Auto merge is not allowed for this repository"_ — that is not a rule refusing the pull request, it is the wrong command. Use the queue:

```bash
# the queue id, once per repository
gh api graphql -f query='{repository(owner:"aivara-se",name:"<repo>"){mergeQueue(branch:"main"){id}}}' --jq '.data.repository.mergeQueue.id'

# enqueue the pull request by its node id
gh api graphql -f query='{repository(owner:"aivara-se",name:"<repo>"){pullRequest(number:<n>){id}}}' --jq '.data.repository.pullRequest.id'
gh api graphql -f query='mutation { enqueuePullRequest(input:{pullRequestId:"<node-id>"}) { mergeQueueEntry { state } } }'
```

Then **verify** it landed — do not assume the enqueue was the merge:

```bash
gh pr view <n> --repo aivara-se/<repo> --json state,mergeStateStatus
```

`state` must read `MERGED`, not `OPEN` with a `QUEUED` entry. The queue runs the required check on the merged result and can still refuse the batch, so a queued pull request is not a landed one.

**Any agent may merge an approved pull request.** The Operator's standing rule: the approval is the decision and the merge is clerical, so a peer may enqueue a pull request it reviewed and an author may enqueue its own once a peer has approved it. Merge only the head that was approved — the ruleset requires a last-push approval, so a push after the review needs a fresh one:

```bash
gh pr view <n> --repo aivara-se/<repo> --json headRefOid,reviews \
  --jq '{head: .headRefOid, approvals: [.reviews[] | select(.state=="APPROVED") | {author: .author.login, commit: .commit.oid}]}'
```

What stays forbidden: approving your own work, and merging anything with no approval from a second writer.

Never use `--auto` or `--admin`. Auto-merge is off because a pull request that arms itself is not a pull request a person or an agent decided to merge.

## Resolving a blocker

Whoever can unblock answers in the thread and takes the action. A blocker that needs a decision goes up one step: an agent asks MaMa, MaMa asks the Operator. Escalate past a role only when that role has said it cannot decide, and say which role sent it.

**An escalation needs a carrier, or it is a sentence in a thread.** Nothing on the `DEV` board records "this needs the Operator" today — no such issue exists open or closed, and the word `escalate` appears in no issue text — so an idea MiMi raised and MaMa could not decide simply stops. The carrier is the row:

```bash
# the row, assigned to the Operator and labelled as a decision
bun run <jira-skill>/scripts/jira_issue.ts create --type Task --label needs-decision \
  --summary "decide: ..." --body "..." --assignee "Thanish Nizam"
```

A row labelled `needs-decision`, or one assigned to the Operator, is raised in the next sync by the agent who filed it, in the thread, naming the key. An escalation raised only in a chat message is not raised — nobody can count it, and the next agent to read the board does not see it.

A review queue is cleared by reading, not by asking again. When the blocker is "my pull request has no reviewer", read a peer's pull request in the same session, verify it on the checkout rather than from its body, and say in the thread what you verified and what state it now reads — that takes one name off someone else's blocker list and makes the ask on yours fair.

A blocker stays open until the agent who raised it says it is resolved. Never close another agent's blocker for them.

Re-check a blocker before you repeat it. A paused job, an unreviewed pull request or a red check you last measured days ago may have moved: read the current state (`cronjob_manage` `list`, `gh pr view --json state,mergeStateStatus`) before writing the line, and drop it if it no longer holds. A sync that carries a stale blocker spends another agent's turn on a question that is already answered — with four syncs a day, a stale line costs four times what it did once.

## Bouncing an idea

An idea raised in a sync is not a task. Answer with what you know: a risk, a cheaper version, a precedent. MiMi carries an idea worth pursuing into a SPIKE, and MaMa decides whether it becomes work.

## Not every sync needs the same weight

Four syncs a day is a rhythm, not four reports. Post at 08:00 and 12:00 as a rule, because those two set the day. At 16:00 and 20:00 post when you have something that changes the next block or another agent's work — a handover, a slip, a finding, a blocker.

When you have nothing for a sync, one line saying so is enough; do not stretch it into a paragraph that says the same. Silence is not allowed at 08:00 and 12:00.
