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

import { fakeAsync, tick } from '@angular/core/testing';
import { waitForTypingPause } from './typing-pause';

describe('waitForTypingPause', () => {
    it('should not wait when there is no delay', () => {
        const pause = waitForTypingPause(0, new AbortController().signal);

        expect(pause).toBeUndefined();
    });

    it('should resolve only after the delay has passed', fakeAsync(() => {
        let resolved = false;

        waitForTypingPause(1000, new AbortController().signal).then(() => (resolved = true));
        tick(999);
        const resolvedBeforeDelay = resolved;
        tick(1);

        expect(resolvedBeforeDelay).toBeFalse();
        expect(resolved).toBeTrue();
    }));

    it('should resolve at once when the wait is aborted', fakeAsync(() => {
        const controller = new AbortController();
        let resolved = false;

        waitForTypingPause(1000, controller.signal).then(() => (resolved = true));
        controller.abort();
        tick(0);

        expect(resolved).toBeTrue();
    }));
});
