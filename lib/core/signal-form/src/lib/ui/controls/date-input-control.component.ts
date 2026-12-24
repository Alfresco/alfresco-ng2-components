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

import { afterRenderEffect, ChangeDetectionStrategy, Component, DestroyRef, inject, input, model, viewChild } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { DateAdapter, MAT_DATE_FORMATS } from '@angular/material/core';
import { MatDatepickerInput, MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { Subject } from 'rxjs';
import { ADF_DATE_FORMATS, AdfDateFnsAdapter } from '@alfresco/adf-core';
import { DateFieldValue } from '../../definition/form-definition.interface';
import { SignalFieldErrorComponent } from '../widgets/field-error/field-error.component';
import { SignalFieldErrorStateDirective } from './field-error-state.directive';
import { SIGNAL_FIELD_INPUTS_HOST_DIRECTIVE, SignalFieldInputsDirective } from './field-inputs.directive';
import { PickerValueWriter } from './picker-value-writer';
import { pickerDate, typedPickerValue } from './picker-values';
import { afterTypingPause } from './typing-pause';

@Component({
    selector: 'adf-signal-date-input',
    templateUrl: './date-input-control.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [SIGNAL_FIELD_INPUTS_HOST_DIRECTIVE],
    providers: [
        { provide: MAT_DATE_FORMATS, useValue: ADF_DATE_FORMATS },
        AdfDateFnsAdapter,
        { provide: DateAdapter, useExisting: AdfDateFnsAdapter }
    ],
    imports: [MatDatepickerModule, MatFormFieldModule, MatInputModule, TranslatePipe, SignalFieldErrorComponent, SignalFieldErrorStateDirective]
})
export class SignalDateInputControlComponent implements FormValueControl<DateFieldValue> {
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
    private readonly dateInput = viewChild.required<MatDatepickerInput<Date>>(MatDatepickerInput);
    private readonly typedText = new Subject<string>();
    private readonly valueWriter = new PickerValueWriter(this.value);

    constructor() {
        afterTypingPause(this.typedText, this.destroyRef).subscribe((text) => this.valueWriter.write(this.parseTypedDate(text)));
        afterRenderEffect({
            write: () => {
                this.dateAdapter.displayFormat = this.displayFormat();
                if (this.valueWriter.takeOutsideChange()) {
                    this.dateInput().value = pickerDate(this.value());
                }
            }
        });
    }

    protected updateTypedDate(text: string): void {
        this.typedText.next(text);
    }

    protected updatePickedDate(pickedDate: Date | null, text: string): void {
        this.valueWriter.write(pickedDate ?? this.parseTypedDate(text));
    }

    private parseTypedDate(text: string): Date | null {
        return typedPickerValue(this.dateAdapter, text, ADF_DATE_FORMATS.parse.dateInput);
    }
}
