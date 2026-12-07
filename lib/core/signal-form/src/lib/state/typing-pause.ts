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

/**
 * Waits for the user to stop typing, so a field's value reaches the form only after a pause.
 *
 * @param delayMs how long to wait, `0` for no wait
 * @param abortSignal tells the wait is over early: a newer edit replaced this one, or the field was touched
 * @returns a promise that resolves when the wait is over, `undefined` when there is nothing to wait for
 */
export const waitForTypingPause = (delayMs: number, abortSignal: AbortSignal): Promise<void> | undefined => {
    if (delayMs <= 0) {
        return undefined;
    }
    return new Promise((resolve) => {
        const timer = setTimeout(resolve, delayMs);
        abortSignal.addEventListener(
            'abort',
            () => {
                clearTimeout(timer);
                resolve();
            },
            { once: true }
        );
    });
};
