# Update Angular failure triage

The `triage` job of `.github/workflows/update-angular-nx.yml` classifies every failure of the update run as **auto-fixable**, **escalate** or **blocked**. The classification is deterministic: agents never decide it.

## Pipeline

1. **Parse** (`parse.mjs`): the full logs of the failed steps are parsed into records with `file`, `line`, `symbol`, `code`, `message`, `errorClass` and `category`. Supported shapes: tsc/ngc/ng-packagr, esbuild, Karma, Prettier syntax errors, `nx format:check` file lists, peer dependency findings, ESLint (stylish, configuration and crash stack traces), builder schema errors and infrastructure errors. Script echoes, file listings and stack frames are ignored. Any remaining error lines of a step become a single `unparsed` record. Each record has a fingerprint built from its error class, code, file, symbol and normalised message.
2. **Classify** (`classify.mjs`): the ordered `RULES` are applied to each record, and the first match wins. Each record gets the rule id and a rationale.
    - Positional signal first: format, lockfile, peer, build, lint and test results are trusted only when their recorded SHA matches the current migration branch head. An older or missing SHA makes the result **blocked** until that check is rerun. This includes checks run before `clean-overrides`, which may change the branch. A failed update stage is **blocked**, while errors parsed from its log receive their own cause classification. A check that passed after the migration schematics ran on the current head counts as auto-fixed.
    - Error class second: renamed APIs and moved imports are mechanical. Removed APIs, changed defaults and behavioural changes are architectural.
    - Ambiguous and unparsed shapes are **escalated**. A lint configuration that no longer loads is escalated; files that are not formatted or that Prettier cannot parse are auto-fixable. A dependency that needs a new major, or an unmet peer, is escalated.
3. **Budget**: escalations are grouped into decisions by error class, symbol and file. When there are more decisions than `maxEscalationsPerRun` (or than the `escalation-budget` workflow input, which overrides it), the triage aborts: the run fails with the full report and no agent is dispatched.
4. **Batch** (`batch.mjs`): records are grouped by escalation, file, category and error class into batches. Each batch is sized to fit `agentTimeoutMinutes`. If a coherent batch needs longer, its timeout is raised up to `maxAgentTimeoutMinutes`; beyond that, the batch is split.
5. **Report** (`report.mjs`): `triage-report.md` is added to the pull request body and the job summary. It starts with a "What broke" table with one row per distinct problem. Each escalation gives what broke, why it is architectural, the options with their trade-offs, and a recommendation.
6. **Agents**: one gh-aw run is dispatched per batch and posts one comment on the pull request. The comment heading includes the checked head SHA, and retries skip batches that already have a comment for that SHA.
    - `update-angular-triage.md` uses the balanced tier and explains the breaking changes and fixes.
    - `update-angular-parse-assist.md` uses the economy tier and extracts unparsed output.
    - Their output is advisory only.

Format check, lint, build and test run only on the files and projects affected since the `base-sha` the update started from (`NX_BASE`). They only report: apart from the Nx migrations, the workflow does not change files. Unit tests run only after the build passes, since the tests of a broken build only repeat its compile errors.

When no affected project has a test target, the test matrix returns `[]` and `hasProjects=false`. Unit tests are skipped, and the pull request reports "no affected test projects" without treating this as a failure.

The original base SHA is saved in the branch's start commit and reused on reruns, even when `develop` has moved forward. For older branches without a saved SHA, the parent of the start commit is used.

## Taxonomy

| Category            | Default      |
| ------------------- | ------------ |
| typescript-type     | auto-fixable |
| renamed-removed-api | escalate     |
| schematic-default   | escalate     |
| template            | auto-fixable |
| test-only           | auto-fixable |
| lint                | auto-fixable |
| behavioural-runtime | escalate     |
| infrastructure      | blocked      |
| unclassified        | escalate     |

## Configuration (`scripts/update-angular/triage-config.json`)

- `maxEscalationsPerRun`: escalation budget.
- `agentTimeoutMinutes`, `maxAgentTimeoutMinutes`, `timeoutUtilisation`, `batchOverheadMinutes`, `minutesPerRecord`, `maxRecordsPerBatch`, `maxAgentInvocations`: batch sizing.
- `knownRenames` (`{ "module": "@a/b", "from": "Old", "to": "New" }`, `module` optional) and `knownModuleMoves` (`{ "from": "Symbol", "to": "@a/c" }`): confirmed mechanical changes. Add the ones the agents propose so the next runs classify them as auto-fixable deterministically.
- `localSelectorPrefixes`: selector prefixes treated as local components in template errors.

## Local run

```sh
node scripts/update-angular/triage-failures.mjs <validationDir> <fullLogsDir> <outDir> <budget-or-empty> <headSha>
```

The gh-aw sources must be compiled after each change: `gh aw compile update-angular-triage update-angular-parse-assist update-angular-implement`.

## Approval

A reviewer with write access comments `/update-angular approve batch-NNN` (handled by `update-angular-nx-feedback.yml`). Optional parts narrow it: `E01` (escalation, recommended option), `E01:2` (escalation, option 2), `auto` (auto-fixable fixes) or a file path, for example `/update-angular approve batch-001 E01:2 auto`. The feedback workflow dispatches `update-angular-implement`, which re-checks that the pull request is still open at the approved head SHA, reads only the triage comment of that batch and SHA, implements its auto-fixable fixes and recommended escalation options, and opens a pull request against the migration branch (never the default branch). The agent is instructed not to edit protected files, including lock files, `package.json` and workflow files. The safe-output policy is explicitly `protected-files: blocked`, so patches touching protected files are denied rather than published with a review notice.

The agent installs dependencies and runs focused checks on explicit project targets before and after the approved changes. A green build is not required: pre-existing unrelated failures do not block the fix PR and must not broaden its scope. The agent writes an approval-bound `validation/result.json` and paired diagnostic logs, archived as `approved-fix-validation`. A workflow gate before safe-output processing requires a resolved targeted fix and `no-regression` assessments with complete paired evidence; missing, malformed, skipped, inconclusive or regressed results block PR creation. Passing-baseline/failing-post results and timeout exit codes also block it. Attribution remains agent-reported, not independently proven by the gate. The PR reports exact commands, baseline/post-change results, targeted-fix evidence and remaining pre-existing failures. Confirmed regressions must be resolved within scope; newly visible diagnostics alone are not proof of a regression.

Implementation dispatches include the original approval comment id. Before checking out the migration branch, trusted scripts from the default branch verify that the unedited comment belongs to the PR, was posted by the claimed human approver who still has write access, and approves exactly the dispatched batch and targets. A matching feedback-bot acknowledgment must bind that comment and scope to the approved SHA. Manual dispatch cannot substitute a different scope or head, and edited or unacknowledged approvals are rejected; post a new approval comment instead.

Approval authorizes a recommendation, not a fixed file list. Error locations do not necessarily include every source file or test needed for a fix. The agent may make necessary supporting changes and must explain each changed file in the separate fix PR. There is deliberately no deterministic file-scope gate: staying within the approved recommendation is an agent instruction and a human review responsibility. Approval identity, batch/targets and SHA are verified independently; protected-file blocking and the validation-result gate remain enforced.
