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

import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    effect,
    ElementRef,
    inject,
    input,
    model,
    signal,
    untracked,
    viewChild,
    ViewContainerRef
} from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { MatIconButton } from '@angular/material/button';
import { DateAdapter, MAT_DATE_FORMATS } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { filter, Subject } from 'rxjs';
import { ADF_DATE_FORMATS, AdfDateFnsAdapter } from '@alfresco/adf-core';
import { DateFieldValue } from '../../definition/form-definition.interface';
import { SignalFieldErrorComponent } from '../widgets/field-error/field-error.component';
import { DEFAULT_TIME_FORMAT, splitDateTimeFormat, usesTwelveHourClock } from './date-time-format';
import { SignalDateTimePickerPanelComponent } from './date-time-picker-panel.component';
import { DateTimePickerPanelData } from './date-time-picker-panel.interface';
import { SignalFieldErrorStateDirective } from './field-error-state.directive';
import { SIGNAL_FIELD_INPUTS_HOST_DIRECTIVE, SignalFieldInputsDirective } from './field-inputs.directive';
import { PickerValueWriter } from './picker-value-writer';
import { pickerDate, typedPickerValue } from './picker-values';
import { afterTypingPause } from './typing-pause';

const DEFAULT_DATE_TIME_FORMAT = `${ADF_DATE_FORMATS.parse.dateInput} ${DEFAULT_TIME_FORMAT}`;
const MINUTE_STEP = 5;
const MIN_PANEL_HEIGHT_PX = 240;
const MIN_PANEL_WIDTH_PX = 296;

@Component({
    selector: 'adf-signal-date-time-input',
    templateUrl: './date-time-input-control.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [SIGNAL_FIELD_INPUTS_HOST_DIRECTIVE],
    providers: [
        { provide: MAT_DATE_FORMATS, useValue: ADF_DATE_FORMATS },
        AdfDateFnsAdapter,
        { provide: DateAdapter, useExisting: AdfDateFnsAdapter }
    ],
    imports: [
        MatFormFieldModule,
        MatIconButton,
        MatIconModule,
        MatInputModule,
        TranslatePipe,
        SignalFieldErrorComponent,
        SignalFieldErrorStateDirective
    ]
})
export class SignalDateTimeInputControlComponent implements FormValueControl<DateFieldValue> {
    protected readonly fieldInputs = inject(SignalFieldInputsDirective);
    readonly value = model.required<DateFieldValue>();
    readonly touched = model(false);
    readonly disabled = this.fieldInputs.disabled;
    readonly readonly = this.fieldInputs.readonly;
    readonly required = this.fieldInputs.required;

    readonly displayFormat = input<string | null>(null);
    readonly minDate = input<Date | null>(null);
    readonly maxDate = input<Date | null>(null);

    private readonly destroyRef = inject(DestroyRef);
    private readonly dateAdapter = inject(AdfDateFnsAdapter);
    private readonly overlay = inject(Overlay);
    private readonly pickerOrigin = viewChild.required('pickerOrigin', { read: ElementRef<HTMLElement> });
    private pickerOverlay: OverlayRef | null = null;
    private readonly viewContainerRef = inject(ViewContainerRef);
    private readonly edited = new Subject<void>();
    private readonly valueWriter = new PickerValueWriter(this.value);

    protected readonly text = signal('');
    protected readonly format = computed(() => this.displayFormat() || DEFAULT_DATE_TIME_FORMAT);

    constructor() {
        this.destroyRef.onDestroy(() => this.pickerOverlay?.dispose());
        afterTypingPause(this.edited, this.destroyRef).subscribe(() => this.valueWriter.write(this.typedValue()));
        effect(() => {
            if (this.valueWriter.takeOutsideChange()) {
                untracked(() => this.text.set(this.textOf(pickerDate(this.value()))));
            }
        });
    }

    protected updateTypedText(text: string): void {
        this.text.set(text);
        this.edited.next();
    }

    protected openPicker(): void {
        if (this.fieldInputs.locked() || this.pickerOverlay) {
            return;
        }
        const overlayRef = this.overlay.create({
            positionStrategy: this.overlay
                .position()
                .flexibleConnectedTo(this.pickerOrigin())
                .withPositions([
                    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
                    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' }
                ])
                .withFlexibleDimensions(true)
                .withViewportMargin(8),
            scrollStrategy: this.overlay.scrollStrategies.reposition(),
            width: Math.max(this.pickerOrigin().nativeElement.offsetWidth, MIN_PANEL_WIDTH_PX),
            minHeight: MIN_PANEL_HEIGHT_PX,
            hasBackdrop: true,
            backdropClass: 'cdk-overlay-transparent-backdrop'
        });
        const panel = overlayRef.attach(new ComponentPortal(SignalDateTimePickerPanelComponent, this.viewContainerRef));
        panel.setInput('data', this.createPanelData());
        panel.instance.picked.subscribe((pickedValue) => this.closePicker(pickedValue));
        panel.instance.cancelled.subscribe(() => this.closePicker());
        overlayRef.backdropClick().subscribe(() => this.closePicker());
        overlayRef
            .keydownEvents()
            .pipe(filter((event) => event.key === 'Escape'))
            .subscribe(() => this.closePicker());
        this.pickerOverlay = overlayRef;
    }

    private createPanelData(): DateTimePickerPanelData {
        return {
            value: pickerDate(this.typedValue()),
            minDate: this.minDate(),
            maxDate: this.maxDate(),
            twelveHour: usesTwelveHourClock(splitDateTimeFormat(this.format()).timeFormat),
            minuteStep: MINUTE_STEP
        };
    }

    private closePicker(pickedValue?: Date): void {
        this.pickerOverlay?.dispose();
        this.pickerOverlay = null;
        this.applyPickedValue(pickedValue);
    }

    private applyPickedValue(pickedValue: Date | undefined): void {
        this.touched.set(true);
        if (pickedValue) {
            this.text.set(this.textOf(pickedValue));
            this.valueWriter.write(pickedValue);
        }
    }

    private typedValue(): Date | null {
        return typedPickerValue(this.dateAdapter, this.text(), this.format());
    }

    private textOf(date: Date | null): string {
        return date ? this.dateAdapter.format(date, this.format()) : '';
    }
}
