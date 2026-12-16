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

import {
    afterRenderEffect,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    input,
    model,
    signal,
    viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormValueControl } from '@angular/forms/signals';
import { DateAdapter, MAT_DATE_FORMATS, MatDateFormats } from '@angular/material/core';
import { MatDatepickerInput, MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTimepickerModule } from '@angular/material/timepicker';
import { TranslatePipe } from '@ngx-translate/core';
import { debounceTime, Subject } from 'rxjs';
import { ADF_DATE_FORMATS, AdfDateFnsAdapter, DateFnsUtils } from '@alfresco/adf-core';
import { DateFieldValue } from '../../definition/form-definition.interface';
import { FieldErrorMessage } from '../widgets/field-error-message';
import { SignalFieldErrorComponent } from '../widgets/field-error/field-error.component';
import { DEFAULT_TIME_FORMAT, splitDateTimeFormat } from './date-time-format';
import { SignalFieldErrorStateDirective } from './field-error-state.directive';
import { combinedDateTime, isSameDateValue, pickerDate, typedPickerValue } from './picker-values';
import { TYPING_PAUSE_MS } from './typing-pause';

const createDateTimePickerFormats = (): MatDateFormats => ({
    parse: { ...ADF_DATE_FORMATS.parse, timeInput: DEFAULT_TIME_FORMAT },
    display: { ...ADF_DATE_FORMATS.display, timeInput: DEFAULT_TIME_FORMAT, timeOptionLabel: DEFAULT_TIME_FORMAT }
});

@Component({
    selector: 'adf-signal-date-time-input',
    templateUrl: './date-time-input-control.component.html',
    styleUrl: './date-time-input-control.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: MAT_DATE_FORMATS, useFactory: createDateTimePickerFormats },
        AdfDateFnsAdapter,
        { provide: DateAdapter, useExisting: AdfDateFnsAdapter }
    ],
    imports: [
        MatDatepickerModule,
        MatTimepickerModule,
        MatFormFieldModule,
        MatInputModule,
        TranslatePipe,
        SignalFieldErrorComponent,
        SignalFieldErrorStateDirective
    ]
})
export class SignalDateTimeInputControlComponent implements FormValueControl<DateFieldValue> {
    readonly value = model.required<DateFieldValue>();
    readonly touched = model(false);
    readonly disabled = input(false, { transform: booleanAttribute });
    readonly readonly = input(false, { transform: booleanAttribute });
    readonly required = input(false, { transform: booleanAttribute });

    readonly inputId = input.required<string>();
    readonly label = input<string>();
    readonly labelAutomationId = input<string>();
    readonly placeholder = input('');
    readonly tooltip = input('');
    readonly error = input<FieldErrorMessage | null>(null);
    readonly displayFormat = input<string | null>(null);
    readonly minDate = input<Date | null>(null);
    readonly maxDate = input<Date | null>(null);

    private readonly dateAdapter = inject(AdfDateFnsAdapter);
    private readonly pickerFormats = inject(MAT_DATE_FORMATS);
    private readonly dayInput = viewChild.required<MatDatepickerInput<Date>>(MatDatepickerInput);
    private readonly day = signal<Date | null>(null);
    private readonly edited = new Subject<void>();
    private lastWrittenValue: DateFieldValue | undefined;

    protected readonly time = signal<Date | null>(null);
    protected readonly timeInputId = computed(() => `${this.inputId()}-time`);
    protected readonly timeFormat = computed(() => splitDateTimeFormat(this.displayFormat() ?? '').timeFormat);
    protected readonly timeInputLabel = computed(() => [this.label(), this.timeFormat()].filter(Boolean).join(' '));
    protected readonly locked = computed(() => this.disabled() || this.readonly());

    constructor() {
        this.edited.pipe(debounceTime(TYPING_PAUSE_MS), takeUntilDestroyed()).subscribe(() => this.writeCombinedValue());
        effect(() => this.applyDisplayFormat());
        afterRenderEffect({
            write: () => {
                const value = this.value();
                if (value !== this.lastWrittenValue) {
                    this.lastWrittenValue = value;
                    const shownDate = pickerDate(value);
                    this.day.set(shownDate);
                    this.time.set(shownDate);
                    this.dayInput().value = shownDate;
                }
            }
        });
    }

    protected updateTypedDay(text: string): void {
        this.day.set(this.parseTypedDay(text));
        this.edited.next();
    }

    protected updatePickedDay(pickedDay: Date | null, text: string): void {
        this.day.set(pickedDay ?? this.parseTypedDay(text));
        this.writeCombinedValue();
    }

    protected updateTime(time: Date | null): void {
        this.time.set(time);
        this.edited.next();
    }

    protected markTouched(): void {
        this.touched.set(true);
    }

    private applyDisplayFormat(): void {
        const { dateFormat, timeFormat } = splitDateTimeFormat(this.displayFormat() ?? '');
        const dateFnsTimeFormat = DateFnsUtils.convertMomentToDateFnsFormat(timeFormat);
        this.dateAdapter.displayFormat = dateFormat;
        this.pickerFormats.parse.timeInput = dateFnsTimeFormat;
        this.pickerFormats.display.timeInput = dateFnsTimeFormat;
        this.pickerFormats.display.timeOptionLabel = dateFnsTimeFormat;
    }

    private parseTypedDay(text: string): Date | null {
        return typedPickerValue(this.dateAdapter, text, this.pickerFormats.parse.dateInput);
    }

    private writeCombinedValue(): void {
        const value = combinedDateTime(this.day(), this.time());
        if (!isSameDateValue(value, this.value())) {
            this.lastWrittenValue = value;
            this.value.set(value);
        }
    }
}
