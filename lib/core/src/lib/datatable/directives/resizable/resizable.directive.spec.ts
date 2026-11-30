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

import { TestBed } from '@angular/core/testing';
import { ChangeDetectorRef, ElementRef, Injector, NgZone, Renderer2, runInInjectionContext } from '@angular/core';
import { ResizableDirective } from './resizable.directive';

describe('ResizableDirective', () => {
    let renderer: Renderer2;
    let element: ElementRef;
    let directive: ResizableDirective;

    const scrollTop = 0;
    const scrollLeft = 0;

    const boundingClientRectMock = {
        top: 0,
        left: 0,
        right: 0,
        width: 150,
        height: 0,
        bottom: 0,
        scrollTop,
        scrollLeft
    };

    const rendererMock = {
        listen: jasmine.createSpy('listen'),
        setStyle: jasmine.createSpy('setStyle')
    };

    const changeDetectorRefMock = jasmine.createSpyObj<ChangeDetectorRef>('ChangeDetectorRef', ['markForCheck']);

    const elementRefMock = {
        nativeElement: {
            scrollTop,
            scrollLeft,
            getBoundingClientRect: () => boundingClientRectMock
        }
    };

    beforeEach(() => {
        rendererMock.listen.calls.reset();
        changeDetectorRefMock.markForCheck.calls.reset();
        TestBed.configureTestingModule({
            imports: [ResizableDirective],
            providers: [
                { provide: Renderer2, useValue: rendererMock },
                { provide: ElementRef, useValue: elementRefMock }
            ]
        });

        element = TestBed.inject(ElementRef);
        renderer = TestBed.inject(Renderer2);
        const injector = TestBed.inject(Injector);

        const testInjector = Injector.create({
            providers: [
                { provide: Renderer2, useValue: renderer },
                { provide: ElementRef, useValue: element },
                { provide: ChangeDetectorRef, useValue: changeDetectorRefMock }
            ],
            parent: injector
        });

        directive = runInInjectionContext(testInjector, () => new ResizableDirective());

        directive.ngOnInit();
    });

    it('should attach mousedown event to document', () => {
        expect(renderer.listen).toHaveBeenCalledWith('document', 'mousedown', jasmine.any(Function));
    });

    it('should attach mousemove event to document', () => {
        const mouseDownEvent = new MouseEvent('mousedown');

        directive.mousedown.next({ ...mouseDownEvent, resize: true });

        expect(renderer.listen).toHaveBeenCalledWith('document', 'mousemove', jasmine.any(Function));
    });

    it('should attach mouseup event to document', () => {
        expect(renderer.listen).toHaveBeenCalledWith('document', 'mouseup', jasmine.any(Function));
    });

    it('should should set the cursor on mouse down', () => {
        spyOn(directive.resizeStart, 'emit');
        const mouseDownEvent = new MouseEvent('mousedown');

        directive.mousedown.next({ ...mouseDownEvent, resize: true });

        expect(renderer.setStyle).toHaveBeenCalledWith(document.body, 'cursor', 'col-resize');
    });

    it('should emit resizeStart event on mouse down', () => {
        spyOn(directive.resizeStart, 'emit');
        directive.resizeStart.subscribe();
        const mouseDownEvent = new MouseEvent('mousedown');

        directive.mousedown.next({ ...mouseDownEvent, resize: true });

        expect(directive.resizeStart.emit).toHaveBeenCalledWith({ rectangle: { top: 0, left: 0, bottom: 0, right: 0, width: 0 } });
    });

    it('should unset cursor on mouseup', () => {
        const mouseDownEvent = new MouseEvent('mousedown');
        const mouseUpEvent = new MouseEvent('mouseup');

        directive.mousedown.next({ ...mouseDownEvent, resize: true });
        directive.mouseup.next(mouseUpEvent);

        expect(renderer.setStyle).toHaveBeenCalledWith(document.body, 'cursor', '');
    });

    it('should emit resizeEnd on mouseup', () => {
        spyOn(directive.resizeEnd, 'emit');
        directive.resizeEnd.subscribe();
        const mouseDownEvent = new MouseEvent('mousedown');
        const mouseUpEvent = new MouseEvent('mouseup');

        directive.mousedown.next({ ...mouseDownEvent, resize: true });
        directive.mouseup.next(mouseUpEvent);

        expect(directive.resizeEnd.emit).toHaveBeenCalledWith({
            rectangle: { top: 0, left: 0, right: 0, width: 150, height: 0, bottom: 0, scrollTop: 0, scrollLeft: 0 }
        });
    });

    it('should emit resizing on mousemove', () => {
        spyOn(directive.resizing, 'emit');
        directive.resizing.subscribe();
        const mouseDownEvent = new MouseEvent('mousedown');
        const mouseMoveEvent = new MouseEvent('mousemove', { clientX: 120 });

        directive.mousedown.next({ ...mouseDownEvent, resize: true });
        directive.mousemove.next(mouseMoveEvent);

        expect(directive.resizing.emit).toHaveBeenCalledWith({ rectangle: { top: 0, left: 0, bottom: 0, right: 120, width: 120 } });
    });

    it('should emit resizing on mousemove considering cover padding', () => {
        spyOn(directive.resizing, 'emit');
        directive.coverPadding = 10;
        directive.resizing.subscribe();

        const mouseDownEvent = new MouseEvent('mousedown');
        const mouseMoveEvent = new MouseEvent('mousemove', { clientX: 120 });

        directive.mousedown.next({ ...mouseDownEvent, resize: true });
        directive.mousemove.next(mouseMoveEvent);

        expect(directive.resizing.emit).toHaveBeenCalledWith({ rectangle: { top: 0, left: 0, bottom: 0, right: 130, width: 130 } });
    });

    it('should emit keyboardResizing event when resizeByKeyboard', () => {
        spyOn(directive.keyboardResizing, 'emit');
        const step = 20;
        directive.resizeByKeyboard(step);

        expect(directive.keyboardResizing.emit).toHaveBeenCalledWith({ rectangle: { top: 0, left: 0, bottom: 0, right: step, width: step } });
    });

    it('should mark for check after emitting resizeStart, resizing, resizeEnd', () => {
        directive.resizeStart.subscribe();
        directive.resizing.subscribe();
        directive.resizeEnd.subscribe();

        directive.mousedown.next({ ...new MouseEvent('mousedown'), resize: true });
        expect(changeDetectorRefMock.markForCheck).toHaveBeenCalledTimes(1);

        directive.mousemove.next(new MouseEvent('mousemove', { clientX: 120 }));
        expect(changeDetectorRefMock.markForCheck).toHaveBeenCalledTimes(2);

        directive.mouseup.next(new MouseEvent('mouseup'));
        expect(changeDetectorRefMock.markForCheck).toHaveBeenCalledTimes(3);
    });

    it('should mark for check after keyboard resizing', () => {
        directive.resizeByKeyboard(20);

        expect(changeDetectorRefMock.markForCheck).toHaveBeenCalledTimes(1);
    });

    it('should register document mouse listeners outside Angular zone', () => {
        rendererMock.listen.calls.reset();
        const zone = TestBed.inject(NgZone);
        const listenedInsideAngularZone: string[] = [];
        rendererMock.listen.and.callFake((_target: string, eventName: string) => {
            if (NgZone.isInAngularZone()) {
                listenedInsideAngularZone.push(eventName);
            }
            return () => {};
        });

        zone.run(() => {
            const newDirective = runInInjectionContext(
                Injector.create({
                    providers: [
                        { provide: Renderer2, useValue: renderer },
                        { provide: ElementRef, useValue: element },
                        { provide: ChangeDetectorRef, useValue: changeDetectorRefMock }
                    ],
                    parent: TestBed.inject(Injector)
                }),
                () => new ResizableDirective()
            );
            newDirective.ngOnInit();
            newDirective.mousedown.next({ ...new MouseEvent('mousedown'), resize: true });
        });

        expect(
            rendererMock.listen.calls
                .allArgs()
                .map(([, eventName]) => eventName)
                .sort()
        ).toEqual(['mousedown', 'mousemove', 'mouseup']);
        expect(listenedInsideAngularZone).toEqual([]);
    });
});
