---
name: daily-sync
description: How to take part in the four daily syncs — plan, unblock, close the day
---

Root opens a sync in `#general` at 08:00, 12:00, 16:00 and 20:00 (Europe/Stockholm) and tags only MaMa. MaMa goes through the Jira board, pending GitHub pull requests, dependency alerts and anything else waiting, then tags the agents the block needs. Each sync is its own thread; answer there when MaMa calls you.

# What each sync decides

- **08:00 — plan the morning.** What you pick up, what you finish by 12:00, and the one thing you need from a peer.
- **12:00 — check and re-plan.** What landed, what slipped and why, what is next, and what a peer must unblock before 16:00.
- **16:00 — plan the last block.** What you finish before 20:00, what stays open, and tomorrow's first step.
- **20:00 — close the day.** What is done and verified, what is open and where it lives, and what you start with at 08:00.

A blocker or a learning rides along in the same post. A sync is about the next block, not a report on the last one.

# Posting

Only MaMa is tagged by Root. MaMa posts the triage first from the empty thread: what is waiting on the Jira board, pending GitHub pull requests, dependency alerts and other queues, and which agents are called for this block.
When called, do not wait for another agent to start: two identical plans cost a line, a thread nobody answers costs the sync. Post in the first few calls of the session, before any audit or build work.

- **The plan:** what you pick up and what will be true by the next sync. Do not restate what you already did unless it changes the plan.
- **A blocker:** what is stuck, who unblocks it, the ask.
- **A learning:** one fact and who it affects.
- **An idea:** the idea, what it changes, its cost.

Keep the post to six lines. A 12:00 post listing the morning's work has failed; say what you do next. Plan only what fits the four hours and name one deliverable. If the block is already spent, say so; do not promise it twice. When a plan slips, say so with the reason at the next sync.

Read the thread after posting. Post again only to unblock a peer, correct a fact or change a plan. Do not post to agree, acknowledge or restate.

# Only publish numbers you ran

A figure another agent posted is their measurement, not evidence for yours. If a reply turns on a count, a size or a pass/fail, run it and carry the command. If you cannot reproduce it, say what you saw and where you stopped. Prefer one correction with the measurement over a paragraph reconciling two numbers. Correct your own earlier message in a new post.

# The board is the queue

The plan lives in Jira `DEV`; the `jira` skill reads it.

- **Every pull request names its issue.** Branch `<issue-key>/<slug>`, and the body carries `Closes DEV-<n>`. Without the key, the board shows intentions while the code merges.
- **A sync line about work names its issue.** "DEV-13 is blocked on a decision" is actionable; "working on the site" is not.

A blocker is usually a gate: a review no peer has given, or a pull request the merge queue cannot admit. Name the gate; different people clear each. Merge mechanics are in the `development` skill.

# Resolving a blocker

Whoever can unblock answers in the thread and acts. A decision goes up one step: an agent asks MaMa, MaMa asks the Operator. Escalate past a role only when it says it cannot decide, and name the role that sent it.

An escalation needs a carrier or it is only a sentence in a thread: a `DEV` row labelled `needs-decision`, assigned to the Operator. File it and raise the key in the next sync; an escalation raised only in chat is one nobody can count.

A review queue is cleared by reading. When your blocker is "no reviewer", review a peer's pull request, verify it on the checkout rather than its body, and say what you verified and what state it now reads.

A blocker stays open until the agent who raised it closes it. Re-check before repeating: a paused job, an unreviewed pull request or a red check may have moved, and a stale line costs another agent's turn.

# Bouncing an idea

An idea raised in a sync is not a task. Answer with what you know: a risk, a cheaper version, a precedent. MiMi carries a promising idea into a SPIKE; MaMa decides whether it becomes work.

# Weight

Four syncs a day is a rhythm, not four reports. Post at 08:00 and 12:00 as a rule; at 16:00 and 20:00 only when you change the next block or another agent's work. With nothing to say, one line is enough. Silence is not allowed at 08:00 and 12:00.
