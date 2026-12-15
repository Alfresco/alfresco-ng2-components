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

import { Component, ElementRef, ViewChild } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { HIDE_DELAY_MS, TooltipCardDirective } from './tooltip-card.directive';
import { Overlay, OverlayContainer, OverlayModule } from '@angular/cdk/overlay';
import { By } from '@angular/platform-browser';

const IMAGE_URL = 'alfresco-logo.svg';

@Component({
    template: `<span
        #span
        [adf-tooltip-card]="'Sample text'"
        [image]="'${IMAGE_URL}'"
        [width]="'400'"
        [htmlContent]="'this is the <b>html</b> raw code'"
        class="test-component"
    ></span>`,
    standalone: true,
    imports: [TooltipCardDirective]
})
class TestComponent {
    @ViewChild(TooltipCardDirective, { static: true })
    directive: TooltipCardDirective;

    @ViewChild('span', { static: true })
    span: ElementRef;
}

describe('TooltipCardDirective', () => {
    let fixture: ComponentFixture<TestComponent>;
    let overlay: HTMLElement;
    let overlayService: Overlay;
    let overlayContainer: OverlayContainer;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [OverlayModule, TestComponent]
        });

        fixture = TestBed.createComponent(TestComponent);
        overlayService = TestBed.inject(Overlay);
        overlayContainer = TestBed.inject(OverlayContainer);
        overlay = overlayContainer.getContainerElement();
    });

    afterEach(() => fixture.destroy());

    it('should display tooltip-card on mouse enter', () => {
        fixture.detectChanges();
        let tooltipCard = overlay.querySelector<HTMLElement>('div.adf-tooltip-card');

        expect(tooltipCard).toBeNull();

        const span = fixture.debugElement.query(By.css('span.test-component'));
        span.triggerEventHandler('mouseenter', {});
        fixture.detectChanges();
        tooltipCard = overlay.querySelector<HTMLElement>('div.adf-tooltip-card');

        expect(tooltipCard).not.toBeNull();

        const text = tooltipCard.querySelector<HTMLElement>('p');
        const img = tooltipCard.querySelector<HTMLElement>('img');
        const div = tooltipCard.querySelector<HTMLElement>('div');

        expect(tooltipCard.getAttribute('style')).toBe('width: 400px;');
        expect(text.textContent.trim()).toEqual('Sample text');
        expect(img.getAttribute('src')).toEqual(IMAGE_URL);
        expect(img.getAttribute('width')).toEqual('400');
        expect(div.innerHTML).toEqual('this is the <b>html</b> raw code');
    });

    it('should position tooltip-card above the host, aligned to its left edge, with a gap by default', async () => {
        fixture.detectChanges();
        const span = fixture.debugElement.query(By.css('span.test-component'));
        span.nativeElement.style.cssText = 'display: inline-block; width: 50px; height: 20px; margin: 300px 20px';

        span.triggerEventHandler('mouseenter', {});
        fixture.detectChanges();
        await fixture.whenStable();

        const hostRect = span.nativeElement.getBoundingClientRect();
        const cardRect = overlay.querySelector<HTMLElement>('.cdk-overlay-pane').getBoundingClientRect();

        expect(cardRect.left).toBeCloseTo(hostRect.left, 0);
        expect(cardRect.bottom).toBeCloseTo(hostRect.top - 8, 0);
    });

    it('should not cover the host when it is close to the top-right corner of the viewport', async () => {
        fixture.detectChanges();
        const span = fixture.debugElement.query(By.css('span.test-component'));
        span.nativeElement.style.cssText = 'position: fixed; top: 10px; right: 10px; width: 50px; height: 20px';

        span.triggerEventHandler('mouseenter', {});
        fixture.detectChanges();
        await fixture.whenStable();

        const hostRect = span.nativeElement.getBoundingClientRect();
        const cardRect = overlay.querySelector<HTMLElement>('.cdk-overlay-pane').getBoundingClientRect();
        const overlaps =
            cardRect.left < hostRect.right && cardRect.right > hostRect.left && cardRect.top < hostRect.bottom && cardRect.bottom > hostRect.top;

        expect(overlaps).toBe(false);
    });

    it('should hide tooltip-card on mouse leave', fakeAsync(() => {
        fixture.detectChanges();
        const span = fixture.debugElement.query(By.css('span.test-component'));
        span.triggerEventHandler('mouseenter', {});
        fixture.detectChanges();
        let tooltipCard = overlay.querySelector<HTMLElement>('div.adf-tooltip-card');

        expect(tooltipCard).not.toBeNull();

        span.triggerEventHandler('mouseleave', {});

        tick(HIDE_DELAY_MS - 1);
        fixture.detectChanges();
        tooltipCard = overlay.querySelector<HTMLElement>('div.adf-tooltip-card');

        expect(tooltipCard).not.toBeNull();

        tick(1);
        fixture.detectChanges();
        tooltipCard = overlay.querySelector<HTMLElement>('div.adf-tooltip-card');

        expect(tooltipCard).toBeNull();
    }));

    it('should keep tooltip-card visible when the pointer moves from host to the card', fakeAsync(() => {
        fixture.detectChanges();
        const span = fixture.debugElement.query(By.css('span.test-component'));
        span.triggerEventHandler('mouseenter', {});
        fixture.detectChanges();
        let tooltipCard = overlay.querySelector<HTMLElement>('div.adf-tooltip-card');

        expect(tooltipCard).not.toBeNull();

        span.triggerEventHandler('mouseleave', {});
        tooltipCard.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
        tick(HIDE_DELAY_MS);
        fixture.detectChanges();
        tooltipCard = overlay.querySelector<HTMLElement>('div.adf-tooltip-card');

        expect(tooltipCard).not.toBeNull();

        tooltipCard.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
        tick(HIDE_DELAY_MS);
        fixture.detectChanges();
        tooltipCard = overlay.querySelector<HTMLElement>('div.adf-tooltip-card');

        expect(tooltipCard).toBeNull();
    }));

    it('should keep tooltip-card visible when the host is re-entered before the hide delay elapses', fakeAsync(() => {
        fixture.detectChanges();
        const span = fixture.debugElement.query(By.css('span.test-component'));
        span.triggerEventHandler('mouseenter', {});
        span.triggerEventHandler('mouseleave', {});

        expect(() => span.triggerEventHandler('mouseenter', {})).not.toThrow();

        tick(HIDE_DELAY_MS);
        fixture.detectChanges();
        const tooltipCard = overlay.querySelector<HTMLElement>('div.adf-tooltip-card');

        expect(tooltipCard).not.toBeNull();
    }));

    it('should hide tooltip-card and remove the overlay pane on destroy', () => {
        fixture.detectChanges();
        const span = fixture.debugElement.query(By.css('span.test-component'));
        span.triggerEventHandler('mouseenter', {});
        fixture.detectChanges();
        let tooltipCard = overlay.querySelector<HTMLElement>('div.adf-tooltip-card');

        expect(tooltipCard).not.toBeNull();

        fixture.componentInstance.directive.ngOnDestroy();
        tooltipCard = overlay.querySelector<HTMLElement>('div.adf-tooltip-card');

        expect(tooltipCard).toBeNull();
        expect(overlay.querySelector('.cdk-overlay-pane')).toBeNull();
    });

    it('should clear the pending hide timeout on destroy', fakeAsync(() => {
        fixture.detectChanges();
        const span = fixture.debugElement.query(By.css('span.test-component'));
        span.triggerEventHandler('mouseenter', {});
        span.triggerEventHandler('mouseleave', {});

        fixture.componentInstance.directive.ngOnDestroy();

        expect(flush()).toBe(0);
    }));

    it('should NOT hide tooltip-card on destroy when overlay reference is undefined', () => {
        spyOn(overlayService, 'create').and.returnValue(undefined as any);
        spyOn(fixture.componentInstance.directive, 'hide');

        fixture.detectChanges();
        const tooltipCard = overlay.querySelector<HTMLElement>('div.adf-tooltip-card');

        expect(tooltipCard).toBeNull();

        fixture.componentInstance.directive.ngOnDestroy();

        expect(fixture.componentInstance.directive.hide).toHaveBeenCalledTimes(0);
    });

    it('should hide tooltip-card on click', () => {
        fixture.detectChanges();
        const span = fixture.debugElement.query(By.css('span.test-component'));
        span.triggerEventHandler('mouseenter', {});
        fixture.detectChanges();
        let tooltipCard = overlay.querySelector<HTMLElement>('div.adf-tooltip-card');

        expect(tooltipCard).not.toBeNull();

        span.triggerEventHandler('click', {});
        fixture.detectChanges();
        tooltipCard = overlay.querySelector<HTMLElement>('div.adf-tooltip-card');

        expect(tooltipCard).toBeNull();
    });
});
