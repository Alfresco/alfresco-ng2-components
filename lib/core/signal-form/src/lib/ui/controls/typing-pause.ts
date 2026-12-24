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

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { debounceTime, Observable } from 'rxjs';

export const TYPING_PAUSE_MS = 700;

/**
 * Waits for the user to pause typing before passing on the latest edit, until the owner is destroyed.
 *
 * @param edits what the user typed, one item per edit
 * @param destroyRef the destruction of the component that listens, which ends the wait
 * @returns the last edit of each burst of typing
 */
export const afterTypingPause = <TEdit>(edits: Observable<TEdit>, destroyRef: DestroyRef): Observable<TEdit> =>
    edits.pipe(debounceTime(TYPING_PAUSE_MS), takeUntilDestroyed(destroyRef));
