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

import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FileDraggableDirective, INPUT_FOCUS_CSS_CLASS } from './file-draggable.directive';

@Component({
    imports: [FileDraggableDirective],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div data-automation-id="drop-area" [adf-file-draggable]="true" (filesDropped)="droppedCount = droppedCount + $event.length">
            <span data-automation-id="dropped-count">{{ droppedCount }}</span>
        </div>
    `
})
class TestHostComponent {
    droppedCount = 0;
}

describe('FileDraggableDirective without zone.js change detection', () => {
    let fixture: ComponentFixture<TestHostComponent>;

    const getDropArea = (): HTMLElement => fixture.debugElement.query(By.css('[data-automation-id="drop-area"]')).nativeElement;

    const createDragEvent = (type: string, files: File[] = []): Event => {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperty(event, 'dataTransfer', { value: { files } });
        return event;
    };

    beforeEach(async () => {
        TestBed.configureTestingModule({
            imports: [TestHostComponent],
            providers: [provideZonelessChangeDetection()]
        });

        fixture = TestBed.createComponent(TestHostComponent);
        await fixture.whenStable();
    });

    it('should update an OnPush host view when files are dropped', async () => {
        getDropArea().dispatchEvent(createDragEvent('drop', [new File(['a'], 'a.txt'), new File(['b'], 'b.txt')]));
        await fixture.whenStable();

        expect(fixture.debugElement.query(By.css('[data-automation-id="dropped-count"]')).nativeElement.textContent.trim()).toBe('2');
    });

    it('should toggle the focus style on dragover and drop', async () => {
        const dropArea = getDropArea();

        dropArea.dispatchEvent(createDragEvent('dragover'));
        expect(dropArea.classList).toContain(INPUT_FOCUS_CSS_CLASS);

        dropArea.dispatchEvent(createDragEvent('drop', [new File(['a'], 'a.txt')]));
        await fixture.whenStable();
        expect(dropArea.classList).not.toContain(INPUT_FOCUS_CSS_CLASS);
    });
});
