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

import { DestroyRef } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { afterTypingPause, TYPING_PAUSE_MS } from './typing-pause';

describe('TYPING_PAUSE_MS', () => {
    it('should be 700 milliseconds', () => {
        expect(TYPING_PAUSE_MS).toBe(700);
    });
});

describe('afterTypingPause', () => {
    const listenToEdits = (): { edits: Subject<string>; heard: string[] } => {
        const edits = new Subject<string>();
        const heard: string[] = [];
        afterTypingPause(edits, TestBed.inject(DestroyRef)).subscribe((edit) => heard.push(edit));
        return { edits, heard };
    };

    it('should pass on the last edit once typing pauses', fakeAsync(() => {
        const { edits, heard } = listenToEdits();

        edits.next('1');
        tick(TYPING_PAUSE_MS - 1);
        edits.next('12');
        tick(TYPING_PAUSE_MS);

        expect(heard).toEqual(['12']);
    }));

    it('should pass on nothing while the user keeps typing', fakeAsync(() => {
        const { edits, heard } = listenToEdits();

        edits.next('1');
        tick(TYPING_PAUSE_MS - 1);

        expect(heard).toEqual([]);
    }));

    it('should stop listening once the component is destroyed', fakeAsync(() => {
        const { edits, heard } = listenToEdits();
        TestBed.resetTestingModule();

        edits.next('1');
        tick(TYPING_PAUSE_MS);

        expect(heard).toEqual([]);
    }));

    it('should work outside an injection context', () => {
        const destroyRef = TestBed.inject(DestroyRef);

        expect(() => afterTypingPause(new Subject<string>(), destroyRef).subscribe()).not.toThrow();
    });
});
