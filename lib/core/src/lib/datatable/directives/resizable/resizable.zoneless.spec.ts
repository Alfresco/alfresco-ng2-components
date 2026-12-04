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

import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ResizableDirective } from './resizable.directive';
import { ResizeHandleDirective } from './resize-handle.directive';
import { ResizeEvent } from './types';

@Component({
    imports: [ResizableDirective, ResizeHandleDirective],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div
            adf-resizable
            #resizable="adf-resizable"
            (resizeStart)="state = 'start'"
            (resizing)="onResizing($event)"
            (resizeEnd)="state = 'end'"
            (keyboardResizing)="onResizing($event)"
        >
            <span data-automation-id="state">{{ state }}</span>
            <span data-automation-id="width">{{ width() }}</span>
            <div adf-resize-handle data-automation-id="handle" [resizableContainer]="resizable"></div>
        </div>
    `
})
class TestHostComponent {
    state = 'idle';
    width = signal(0);

    onResizing(event: ResizeEvent) {
        this.width.set(event.rectangle.width);
    }
}

describe('Resize directives without zone.js change detection', () => {
    let fixture: ComponentFixture<TestHostComponent>;

    const text = (id: string): string => fixture.debugElement.query(By.css(`[data-automation-id="${id}"]`)).nativeElement.textContent.trim();

    const getContainer = (): HTMLElement => fixture.debugElement.query(By.directive(ResizableDirective)).nativeElement;

    beforeEach(async () => {
        TestBed.configureTestingModule({
            imports: [TestHostComponent],
            providers: [provideZonelessChangeDetection()]
        });

        fixture = TestBed.createComponent(TestHostComponent);
        await fixture.whenStable();
    });

    it('should update an OnPush host view when resizing starts and ends from native events', async () => {
        const handle: HTMLElement = fixture.debugElement.query(By.css('[data-automation-id="handle"]')).nativeElement;

        handle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: 0 }));
        await fixture.whenStable();
        expect(text('state')).toBe('start');

        document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
        await fixture.whenStable();
        expect(text('state')).toBe('end');
    });

    it('should update an OnPush host view while dragging', async () => {
        const handle: HTMLElement = fixture.debugElement.query(By.css('[data-automation-id="handle"]')).nativeElement;

        const initialWidth = Math.round(getContainer().getBoundingClientRect().width);

        handle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: 0 }));
        handle.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: 50 }));
        await fixture.whenStable();
        expect(text('width')).toBe(`${initialWidth + 50}`);

        document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
        await fixture.whenStable();
    });

    it('should update an OnPush host view after keyboard resizing', async () => {
        const handle = fixture.debugElement.query(By.css('[data-automation-id="handle"]'));

        const initialWidth = Math.round(getContainer().getBoundingClientRect().width);

        handle.triggerEventHandler('keydown', new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        await fixture.whenStable();

        expect(text('width')).toBe(`${initialWidth + 20}`);
    });
});
