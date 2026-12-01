#!/usr/bin/env bash
# Dispatches one bounded agent invocation per batch, skipping comments already posted for this head.
# Required environment: GH_TOKEN, GH_REPO, MATRIX, PR_NUMBER, BRANCH, HEAD_SHA, REF, RUN_ID
set -euo pipefail

: "${GH_REPO:?}" "${MATRIX:?}" "${PR_NUMBER:?}" "${BRANCH:?}" "${HEAD_SHA:?}" "${REF:?}" "${RUN_ID:?}"

COMMENTS=$(gh api --paginate "repos/$GH_REPO/issues/$PR_NUMBER/comments" --jq '.[].body')
jq -c '.[]' <<< "$MATRIX" | while read -r BATCH; do
  ID=$(jq -r '.batch' <<< "$BATCH")
  KIND=$(jq -r '.kind' <<< "$BATCH")
  TIMEOUT=$(jq -r '.timeout' <<< "$BATCH")
  MARKER="### 🩺 Triage $ID — $HEAD_SHA"
  if grep -Fq "$MARKER" <<< "$COMMENTS"; then
    echo "Skipping $ID: triage comment already exists for $HEAD_SHA"
    continue
  fi
  WORKFLOW=update-angular-triage.lock.yml
  if [ "$KIND" = "parse-assist" ]; then
    WORKFLOW=update-angular-parse-assist.lock.yml
  fi
  echo "Dispatching $ID ($KIND, $TIMEOUT minutes) to $WORKFLOW"
  gh workflow run "$WORKFLOW" --ref "$REF" \
    -f pull-request="$PR_NUMBER" -f run-id="$RUN_ID" -f batch="$ID" -f branch="$BRANCH" -f head-sha="$HEAD_SHA" -f timeout-minutes="$TIMEOUT"
done
