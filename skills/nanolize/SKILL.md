---
name: nanolize
description: Rewrite repos smaller with nanolize; wired per sandbox.
---

# nanolize: evidence-backed repository rewrite

nanolize rewrites a repository into a smaller implementation that keeps selected
behavior, verified against frozen checks of the original. Upstream:
https://github.com/NVlabs/nanolize · docs: https://nvlabs.github.io/nanolize/doc

## How it is wired here

Three parts, all installed in your sandbox:

- **The CLI** at `/root/.local/bin/nanolize`. `/root/.bashrc` and `/root/.profile` put
  `$HOME/.local/bin` on `PATH`, so a shell that reads either finds it unqualified; only a
  cleared environment (`env -i`) misses it. Call it by the absolute path when in doubt.
- **The MCP server**, `nanolize serve`, registered per profile as the `nanolize` server.
  Its tools appear as `mcp__nanolize__<tool>` (51 of them) behind `tool_search`.
- **The author runner**: Command Code (`cmd`), authenticated as the fleet's shared
  account. nanolize never picks a runner itself; you give it one.

nanolize runs **inside your sandbox**, not on the host. Loopback servers (the review
page, the run dashboard) and the job's execution work there. Do not follow upstream
advice to run it "outside a sandbox": that guidance is for a host install.

## Start a run

The MCP tools are the supported interface: `discover_capabilities`, `plan_capabilities`,
`propose_contract`, `capture_capability_baseline`, `start_execution_review`,
`submit_execution_review`, `execution_job_status`, `create_run_report`. Search for them
with `tool_search` before concluding they are missing.

The CLI is equivalent and easier to drive from `terminal`:

```bash
/root/.local/bin/nanolize doctor --json --runner /root/nanolize-runner.json <repo>
```

`doctor` reports `ready_for_authorized_execution` when the runner is found. Anything
else names the missing piece.

## The runner file

`/root/nanolize-runner.json` holds the author command:

```json
["python3", "/root/.local/bin/nanocmd-runner"]
```

`/root/.local/bin/nanocmd-runner` is the adapter that runs `cmd` headless and translates
its camelCase token usage (`inputTokens`, `cacheReadTokens`) into the snake_case
`usage` object nanolize reads (`input_tokens`, `cache_read_input_tokens`). Without it the
author's trial fails with `no_usage` and the job pauses before preparing anything.

Pass the runner file to `--runner` only. `--controller-policy` and `--check-validation`
take their own policy object — `runner_argv`, `max_rounds` and the rest — and fed the
runner array they die with `dictionary update sequence element #0 has length 7`. Under
`--strategy fixed` neither the controller policy nor its runner is needed, which is what
the fleet uses; `--strategy controller` is not usable with `cmd` at all, because the
controller trial asks for a structured tool call and `cmd` answers in `finalText`, so the
trial reports `no_answer` and `missing_usage`.

## A run, end to end

```bash
# 1. a capability manifest: every production source file mapped, tests as checks
#    (write it yourself from discover_capabilities; a directory group is not a capability)
# 2. a private state root outside the repository
/root/.local/bin/nanolize review <repo> --capabilities caps.json \
  --state-root /path/outside/repo/state --runner /root/nanolize-runner.json \
  --strategy fixed --allow-execution --unattended --json

# 3. start it (the receipt carries submit_code when --unattended)
/root/.local/bin/nanolize review-submit <review_id> --state-root <state> \
  --submit-code <code> --allow-execution --json

# 4. follow it
/root/.local/bin/nanolize job-status <review_id> <job_id> --state-root <state> --json
```

Without `unattended=on` a person must press Submit on the local page; never submit for
them unless they asked for an unattended run.

## Manifest rules that stop a submission

- **Map every production source file.** An unmapped one is refused:
  `Rewrite graph has unmapped production source`.
- **At least one `compare: "output"` check per written capability.** Exit codes alone are
  refused: `behavior_output_contract_missing`. A check that prints values is a behavior
  fingerprint; `compare: "exit"` is not.
- **Launcher configuration is not production source.** `pyproject.toml`, `Makefile` and
  the like are refused inside `paths`; put them in the manifest's `carry` list so a
  candidate keeps them.
- **A capability with no valid test is carried unchanged**, and the delivery then reports
  it as carried rather than verified. That is a real gap, not a pass.

## Pitfalls seen in this fleet

- **Commit a `.gitignore` before the first run.** A repository that tracks `__pycache__`
  fails at `run_checks` with `the job's sealed worktree differs from its commit`, because
  running the tests mutates the tracked bytecode. The runner reads clean, so the error
  looks like a model failure and is not one.
- **`cmd` taste learning writes into the repository.** `taste-learning` is off in the
  fleet config (`cmd config set taste-learning false --scope user`). If it is ever turned
  back on, `cmd` creates `.commandcode/taste/taste.md` in the working tree and it lands in
  the candidate commit.
- **`completed_with_gaps` is not success.** The behavior checks passed and the token
  target was not met, or no installation check was configured. Read `evaluate_acceptance`,
  and report the gap instead of calling the rewrite done.
- **Verify the candidate yourself.** Run the repository's own tests in the job's
  `worktree/` and compare the behavior check output against the original. The job's
  verdict is evidence, not proof.

## Reporting

Name the outcome plainly: what the job delivered, which checks passed, which targets were
missed, and the job's private state directory. A rewrite is a reviewed change, not a
merge: results stay on the job's branch and nothing is pushed without
`--publish-remote`.
