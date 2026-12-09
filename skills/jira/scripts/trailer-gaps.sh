#!/bin/bash
# List merged pull requests that carry `Closes DEV-<n>` but whose issue has not
# reached Done, as TSV: repo, number, mergedAt, key, status, assignee.
#
#   bash trailer-gaps.sh [since-ISO] [repo ...]
#   bash trailer-gaps.sh --selftest
#
# --selftest needs no network or Jira credentials: it runs four bodies through
# the same jq filter the scan uses, so a quoted trailer cannot pass as one.
#
# Defaults: since 2026-11-22T00:00:00Z, all repositories listed by gh repo list.
#
# Why this exists: the GitHub for Jira app is not installed on aivara-se, so a
# `Closes DEV-<n>` trailer moves nothing by itself. The convention is that the
# merger performs the transition, and a hand that forgets leaves a merged pull
# request whose row still reads To Do. Measured 2026-12-08: .website#288 merged
# 2026-12-07T11:14:30Z with `Closes DEV-53` in its body and DEV-53 still reads
# To Do, assigned MaMa.
#
# A row named here is a candidate, not a verdict. A pull request can merge with
# its issue deliberately left in In Review because a follow-up is pending
# (DEV-64 on 2026-12-08), so read the row before moving it.
#
# A trailer is a line of its own, optionally after a list marker. A sentence
# that quotes `Closes DEV-53` is prose, not a trailer: at 750b759 .agents#88
# matched itself and reported DEV-53 as a gap for a row it never claimed.

set -euo pipefail

trailer_filter='[scan("(?im)^[ \\t]*(?:[-*][ \\t]+)?closes\\s+DEV-[0-9]+") | scan("DEV-[0-9]+")] | unique | join(" ")'

if [ "${1:-}" = "--selftest" ]; then
  fail=0
  check() {
    local name=$1 body=$2 want=$3 got
    got=$(printf '%s' "$body" | jq -Rnr --arg b "$body" "\$b | $trailer_filter")
    if [ "$got" = "$want" ]; then
      printf 'ok   %-44s -> [%s]\n' "$name" "$got"
    else
      printf 'FAIL %-44s -> [%s], want [%s]\n' "$name" "$got" "$want"
      fail=1
    fi
  }
  check "quotes a trailer inside a sentence" \
    'The body says .website#288 merged with "Closes DEV-53" and DEV-53 still read To Do.' ""
  check "quotes a trailer in a block quote" \
    $'> Closes DEV-53' ""
  check "carries a trailer on its own line" \
    $'Closes DEV-64\n\nWhy it exists.' "DEV-64"
  check "carries one after a list marker, once" \
    $'- Closes DEV-62\n- Closes DEV-62' "DEV-62"
  exit "$fail"
fi

set -a
# shellcheck disable=SC1091
. "${JIRA_ENV:-/root/.secrets/jira.env}"
set +a

since="${1:-2026-11-22T00:00:00Z}"
shift || true
if [ "$#" -gt 0 ]; then repos=("$@"); else
  mapfile -t repos < <(gh repo list aivara-se --limit 100 --json name --jq '.[].name')
fi

checked=0
gaps=0
printf 'repo\tnumber\tmergedAt\tkey\tstatus\tassignee\n'

for r in "${repos[@]}"; do
  while IFS=$'\t' read -r number merged keys; do
    [ -z "$number" ] && continue
    for k in $keys; do
      checked=$((checked + 1))
      # Jira statuses contain spaces ("In Review"), so join on a unit separator
      # rather than a tab: `read -r a b` would split "In Review" into two words.
      row=$(
        curl -s -u "$JIRA_USERNAME:$JIRA_API_TOKEN" \
          "$JIRA_URL/rest/api/3/issue/$k?fields=status,assignee" \
        | jq -r '[.fields.status.name, (.fields.assignee.displayName // "-")] | join("\u001f")'
      )
      status="${row%%$'\x1f'*}"
      assignee="${row#*$'\x1f'}"
      if [ "$status" != "Done" ]; then
        printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$r" "$number" "$merged" "$k" "$status" "$assignee"
        gaps=$((gaps + 1))
      fi
    done
  done < <(
    gh pr list -R "aivara-se/$r" --state merged --limit 300 \
      --json number,mergedAt,body \
      --jq ".[] | select(.mergedAt>\"$since\") | \"\(.number)\t\(.mergedAt)\t\((.body // \"\") | $trailer_filter)\"" \
      2>/dev/null | awk -F'\t' '$3 != ""'
  )
done

# The summary goes to stderr so the TSV stays pipeable.
echo "--- since $since across ${#repos[@]} repositories: $checked trailer(s), $gaps not Done" >&2
