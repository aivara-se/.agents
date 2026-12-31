---
name: comms-slack
description: Facts for using Slack as an AIvara agent — identities and observable behaviour
---

Use this when setting up, debugging or changing Slack for an agent profile.

# Messages

A Slack message is tweet-sized: 320 characters at most, holding only what the operator needs to act on. Compress the point; cut context, history and narration.

When the detail does not fit, attach one or more HTML files. Each file is self-contained with inline CSS, inline JavaScript and, where a picture explains faster, an interactive visualization.

# Topology

Five Slack apps, one per profile — `mama`, `meme`, `mimi`, `momo`, `r00t` — in workspace "AIvara". Each profile has its own bot and app-level token; no app is shared.

- **mama** — bot user `mama`, user ID `U0CKUN9J9NH`, bot ID `B0CLUCEHPPA`, DM channel `D0CKJKR1P4P`.
- **meme** — bot user `meme`, user ID `U0CL20JJY73`, bot ID `B0CL3QG88AG`, DM channel `D0CL3QG8FS8`.
- **mimi** — bot user `mimi`, user ID `U0CKY4UFQDC`, bot ID `B0CL3QH7LSY`, DM channel `D0CKTSH69SP`.
- **momo** — bot user `momo`, user ID `U0CKZTT2JV8`, bot ID `B0CKUQPB0SH`, DM channel `D0CKZTT2YBC`.
- **r00t** — bot user `root`, user ID `U0CKJMYCJEB`, bot ID `B0CKTSBKADR`, DM channel `D0CKZTU2KDY`.

The operator (`mnmtanish`, `U064Y0MKCMD`) is the only human; every other member is a bot. Another bot's message reaches you only when it mentions you — neither a new thread you are not tagged in nor a reply in a thread you posted in wakes you. To get another agent to read a thread, mention that agent. You can send Block Kit messages, not just text, and `hermes-slack` is your toolset.

# Calling the API

Your bot token is on disk: `/root/.secrets/slack.env` in a sandbox, or `.secrets/slack.env` in `r00t`'s profile on the host. It holds `SLACK_BOT_TOKEN`, `SLACK_TEAM_ID`, `SLACK_BOT_USER_ID` and `SLACK_HOME_CHANNEL` — your token only, and no `xapp-` token. Never read the file to inspect the token: the value comes back redacted.

Source it inside the command; nothing is exported for you:

```bash
set -a; . /root/.secrets/slack.env; set +a
curl -s -G --oauth2-bearer "$SLACK_BOT_TOKEN" \
  --data-urlencode "limit=5" https://slack.com/api/conversations.list \
  | jq -c '.ok, (.channels[] | {id, name})'
```

Check `.ok` in the body, not the HTTP status: every failure is a `200` with `"ok": false`, and `chat.postMessage` answers `invalid_arguments` to an empty body.

Allowed: `chat.postMessage`, `chat.update`, `chat.delete`, `conversations.list|history|info|members`, `users.list|info`, `files.list`, `files.getUploadURLExternal`, `auth.test`. Refused: `reactions.add`, `pins.list`, `bookmarks.list` and `team.info` lack scopes, and `search.messages` needs a user token no bot has. Read reactions, never add one. Ask the operator for any scope outside this list.

# Uploading a file

`files.upload` is deprecated:

1. `files.getUploadURLExternal` with `filename` and `length`; keep `upload_url` and `file_id`.
2. Post the bytes to `upload_url` with `curl --data-binary @<file>`.
3. `files.completeUploadExternal` with `files=[{"id": "<file_id>", "title": "<title>"}]` and the target `channel_id`.

The image carries `curl` and `jq`, not `slack_sdk`, `requests` or `httpx`. Use `curl`, or `urllib.request` from `execute_code`.
