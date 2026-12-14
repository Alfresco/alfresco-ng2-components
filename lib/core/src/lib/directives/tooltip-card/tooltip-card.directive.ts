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

import { ComponentRef, Directive, ElementRef, HostListener, Input, OnDestroy, OnInit, inject } from '@angular/core';
import { ConnectedPosition, HorizontalConnectionPos, Overlay, OverlayPositionBuilder, OverlayRef, VerticalConnectionPos } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { TooltipCardComponent } from './tooltip-card.component';

// Lets the pointer travel from the host to the card across the offset gap
export const HIDE_DELAY_MS = 100;

const OPPOSITE_HORIZONTAL: Record<HorizontalConnectionPos, HorizontalConnectionPos> = { start: 'end', center: 'center', end: 'start' };
const OPPOSITE_VERTICAL: Record<VerticalConnectionPos, VerticalConnectionPos> = { top: 'bottom', center: 'center', bottom: 'top' };

@Directive({
    selector: '[adf-tooltip-card]'
})
export class TooltipCardDirective implements OnInit, OnDestroy {
    private readonly overlay = inject(Overlay);
    private readonly overlayPositionBuilder = inject(OverlayPositionBuilder);
    private readonly elementRef = inject(ElementRef);

    @Input('adf-tooltip-card') text = '';
    @Input() image = '';
    @Input() width = '300';
    @Input() htmlContent = '';
    @Input() originX: 'start' | 'center' | 'end' = 'start';
    @Input() originY: 'top' | 'center' | 'bottom' = 'top';
    @Input() overlayX: 'start' | 'center' | 'end' = 'start';
    @Input() overlayY: 'top' | 'center' | 'bottom' = 'bottom';
    @Input() offsetX = 0;
    @Input() offsetY = -8;

    private overlayRef: OverlayRef;
    private hideTimeout: ReturnType<typeof setTimeout>;

    ngOnDestroy(): void {
        clearTimeout(this.hideTimeout);
        this.overlayRef?.dispose();
    }

    ngOnInit(): void {
        const preferred: ConnectedPosition = {
            originX: this.originX,
            originY: this.originY,
            overlayX: this.overlayX,
            overlayY: this.overlayY,
            offsetY: this.offsetY,
            offsetX: this.offsetX
        };

        // CDK uses the first position that fits in the viewport, so near an edge the card moves beside the host instead of over it
        const positionStrategy = this.overlayPositionBuilder
            .flexibleConnectedTo(this.elementRef)
            .withPositions([
                preferred,
                this.flipVertically(preferred),
                this.flipHorizontally(preferred),
                this.flipHorizontally(this.flipVertically(preferred))
            ]);

        this.overlayRef = this.overlay.create({ positionStrategy });
        this.overlayRef?.overlayElement.addEventListener('mouseenter', () => clearTimeout(this.hideTimeout));
        this.overlayRef?.overlayElement.addEventListener('mouseleave', () => this.scheduleHide());
    }

    @HostListener('mouseenter')
    show() {
        clearTimeout(this.hideTimeout);
        if (this.overlayRef?.hasAttached()) {
            return;
        }

        const tooltipRef: ComponentRef<TooltipCardComponent> = this.overlayRef?.attach(new ComponentPortal(TooltipCardComponent));
        tooltipRef.instance.text = this.text;
        tooltipRef.instance.image = this.image;
        tooltipRef.instance.width = this.width;
        tooltipRef.instance.htmlContent = this.htmlContent;
    }

    @HostListener('mouseleave')
    scheduleHide() {
        clearTimeout(this.hideTimeout);
        this.hideTimeout = setTimeout(() => this.hide(), HIDE_DELAY_MS);
    }

    @HostListener('click')
    hide() {
        clearTimeout(this.hideTimeout);
        this.overlayRef?.detach();
    }

    private flipHorizontally(position: ConnectedPosition): ConnectedPosition {
        return {
            ...position,
            originX: OPPOSITE_HORIZONTAL[position.originX],
            overlayX: OPPOSITE_HORIZONTAL[position.overlayX],
            offsetX: -position.offsetX
        };
    }

    private flipVertically(position: ConnectedPosition): ConnectedPosition {
        return {
            ...position,
            originY: OPPOSITE_VERTICAL[position.originY],
            overlayY: OPPOSITE_VERTICAL[position.overlayY],
            offsetY: -position.offsetY
        };
    }
}
