/*!
 * @license
 * Copyright © 2005-2026 Hyland Software, Inc. and its affiliates. All rights reserved.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import fs from 'node:fs';
import process from 'node:process';
import { main } from './lib/cli.mjs';

const COMMAND_PATTERN = /^\/update-angular(?=\s|$)\s*(\S*)[^\S\n]*(.*)$/i;
const BATCH_PATTERN = /^batch-\d{3}$/i;
const ESCALATION_TARGET_PATTERN = /^E\d{2}(:[1-9]\d?)?$/i;
const FILE_TARGET_PATTERN = /^(?!.*\.\.)[\w@.\-]+(\/[\w@.\-]+)*$/;
const AUTO_TARGET = 'auto';
const MAX_TARGETS = 10;
const BRANCH_PATTERN = /^chore\/update-angular-\d+\.\d+\.\d+$/;
const COMMANDS = ['approve', 'help'];
const ROLES_WITH_WRITE_ACCESS = ['admin', 'maintain', 'write'];
const FEEDBACK_MARKER = '<!-- update-angular-feedback -->';
const USAGE = [
    '| Command | What it does |',
    '| --- | --- |',
    '| `/update-angular approve batch-NNN` | Approves the recommendation of one triage comment (`### 🩺 Triage batch-NNN`) and implements only that one. |',
    '| `/update-angular approve batch-NNN E01 E02:2 auto path/to/file.ts` | Narrows the approval to the listed parts of that comment: an escalation (`E01` for its recommended option, `E02:2` for option 2), `auto` for its auto-fixable fixes, or the file of a section. |',
    '| `/update-angular help` | Shows this message. |'
].join('\n');

/**
 * Reads the command of a comment: the words after `/update-angular` on its first non-empty line.
 * @param body comment text
 * @returns the command in lower case, its argument (the batch) and the targets that narrow it, or undefined when the comment holds no command
 */
function parseCommand(body) {
    const firstLine = body
        .split('\n')
        .map((line) => line.trim())
        .find(Boolean);
    const match = firstLine?.match(COMMAND_PATTERN);

    if (!match) {
        return undefined;
    }
    const [argument = '', ...targets] = match[2].split(/[\s,]+/).filter(Boolean);

    return { command: match[1].toLowerCase(), argument: argument.toLowerCase(), targets };
}

/**
 * Tells whether a word names a part of a triage comment: an escalation with an optional option number, `auto`, or a repository file path.
 * @param target word written after the batch id
 * @returns true when accepted
 */
function isTarget(target) {
    return ESCALATION_TARGET_PATTERN.test(target) || target.toLowerCase() === AUTO_TARGET || FILE_TARGET_PATTERN.test(target);
}

/**
 * Decides whether a command is accepted. The commenter is checked first, so that people without access learn nothing else.
 * @param situation the command, the role of the commenter and what the pull request is
 * @returns `accepted` for an approval, `info` for a command that only needs a reply, or `rejected` with the reason to show
 */
function decide(situation) {
    const { command, argument, targets, role, state, headRef, headRepository, repository } = situation;
    const rejected = (reason) => ({ verdict: 'rejected', reason });

    if (!ROLES_WITH_WRITE_ACCESS.includes(role)) {
        return rejected('Only people with write access to the repository can use this command.');
    }
    if (state !== 'open') {
        return rejected('This pull request is not open.');
    }
    if (headRepository !== repository) {
        return rejected('This pull request comes from a fork, only pull requests opened by the update workflow are handled.');
    }
    if (!BRANCH_PATTERN.test(headRef)) {
        return rejected('This is not a pull request opened by the update workflow: its branch is not `chore/update-angular-<version>`.');
    }
    if (!COMMANDS.includes(command)) {
        return rejected(command ? `\`${command}\` is not a command.` : 'No command was given.');
    }

    if (command === 'approve' && !BATCH_PATTERN.test(argument)) {
        return rejected('Say which recommendation to approve with the id of its triage comment, for example `/update-angular approve batch-001`.');
    }

    if (command === 'approve') {
        const invalid = targets.find((target) => !isTarget(target));
        if (invalid !== undefined || targets.length > MAX_TARGETS) {
            return rejected(
                invalid === undefined
                    ? `At most ${MAX_TARGETS} parts can be approved at once.`
                    : `\`${invalid.slice(0, 80)}\` is not a part of a triage comment: use an escalation such as \`E01\` or \`E01:2\`, \`auto\`, or a repository file path.`
            );
        }
    }

    return { verdict: command === 'approve' ? 'accepted' : 'info' };
}

/**
 * Builds the reply posted on the pull request.
 * @param decision the verdict, and the reason when rejected
 * @param situation the command, who wrote it and the commit the pull request was at
 * @returns markdown
 */
function buildReply(decision, situation) {
    const { command, argument, targets, commenter, headSha, commentId } = situation;
    const scope = targets.length ? `${targets.map((target) => `\`${target}\``).join(', ')} of \`${argument}\`` : `\`${argument}\``;

    if (decision.verdict === 'rejected') {
        return `${FEEDBACK_MARKER}\n### ⚠️ Command not accepted\n\n${decision.reason}\n\n${USAGE}\n`;
    }
    if (command === 'help') {
        return `${FEEDBACK_MARKER}\n### ℹ️ Update Angular and Nx\n\n${USAGE}\n`;
    }

    return [
        FEEDBACK_MARKER,
        '### 👍 Approval received',
        `@${commenter} approved the recommendation of ${scope} for \`${headSha.slice(0, 10)}\`.`,
        'Only what was approved is being implemented. A pull request against this branch will be opened if it produces changes. The approval only applies to this batch and this commit.',
        `<!-- update-angular-approval sha=${headSha} batch=${argument} targets=${targets.join(',')} by=${commenter} comment=${commentId} -->`,
        ''
    ].join('\n\n');
}

/**
 * Handles a comment on a pull request: decides whether its command is accepted and writes the reply.
 * A comment that only looks like a command, such as `/update-angular-foo`, is ignored without a reply.
 * Everything comes from environment variables, so the comment text never goes through a shell.
 * @param replyFile file receiving the reply markdown, not written when the comment is ignored
 */
function handleFeedbackComment(replyFile) {
    const env = (name) => process.env[name] ?? '';
    const parsed = parseCommand(env('COMMENT_BODY'));
    const command = parsed?.command;
    const situation = {
        command: command ?? '',
        commentId: env('COMMENT_ID'),
        argument: parsed?.argument ?? '',
        targets: parsed?.targets ?? [],
        commenter: env('COMMENTER'),
        role: env('COMMENTER_ROLE'),
        state: env('PR_STATE'),
        headRef: env('PR_HEAD_REF'),
        headRepository: env('PR_HEAD_REPOSITORY'),
        headSha: env('PR_HEAD_SHA'),
        repository: env('REPOSITORY')
    };
    const decision = command === undefined ? { verdict: 'ignored' } : decide(situation);

    if (decision.verdict !== 'ignored') {
        fs.writeFileSync(replyFile, buildReply(decision, situation));
    }
    if (decision.verdict === 'accepted' && process.env.GITHUB_OUTPUT) {
        fs.appendFileSync(process.env.GITHUB_OUTPUT, `batch=${situation.argument}\ntargets=${situation.targets.join(' ')}\n`);
    }
    process.stdout.write(decision.verdict);
}

main(handleFeedbackComment);
