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

import { Component, inject } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SIGNAL_FIELD_INPUTS_HOST_DIRECTIVE, SignalFieldInputsDirective } from './field-inputs.directive';

@Component({
    selector: 'adf-test-field-control',
    template: '',
    hostDirectives: [SIGNAL_FIELD_INPUTS_HOST_DIRECTIVE]
})
class TestFieldControlComponent {
    readonly fieldInputs = inject(SignalFieldInputsDirective);
}

describe('SignalFieldInputsDirective', () => {
    let fixture: ComponentFixture<TestFieldControlComponent>;

    const setInput = (name: string, value: unknown): void => {
        fixture.componentRef.setInput(name, value);
        fixture.detectChanges();
    };

    beforeEach(() => {
        fixture = TestBed.createComponent(TestFieldControlComponent);
        fixture.componentRef.setInput('inputId', 'amount-1');
        fixture.detectChanges();
    });

    it('should expose the shared inputs of a field control with their defaults', () => {
        const { fieldInputs } = fixture.componentInstance;

        expect({
            inputId: fieldInputs.inputId(),
            label: fieldInputs.label(),
            placeholder: fieldInputs.placeholder(),
            tooltip: fieldInputs.tooltip(),
            error: fieldInputs.error(),
            required: fieldInputs.required()
        }).toEqual({ inputId: 'amount-1', label: undefined, placeholder: '', tooltip: '', error: null, required: false });
    });

    it('should take the shared inputs from the element using the control', () => {
        setInput('label', 'Price');
        setInput('labelAutomationId', 'adf-price-label');
        setInput('placeholder', '100');
        setInput('tooltip', 'Enter a price');
        setInput('error', { key: 'FORM.FIELD.REQUIRED' });
        const { fieldInputs } = fixture.componentInstance;

        expect({
            label: fieldInputs.label(),
            labelAutomationId: fieldInputs.labelAutomationId(),
            placeholder: fieldInputs.placeholder(),
            tooltip: fieldInputs.tooltip(),
            error: fieldInputs.error()
        }).toEqual({
            label: 'Price',
            labelAutomationId: 'adf-price-label',
            placeholder: '100',
            tooltip: 'Enter a price',
            error: { key: 'FORM.FIELD.REQUIRED' }
        });
    });

    it('should not lock a field that is neither disabled nor read-only', () => {
        const { locked } = fixture.componentInstance.fieldInputs;

        expect(locked()).toBeFalse();
    });

    it('should lock a disabled field', () => {
        setInput('disabled', true);
        const { locked } = fixture.componentInstance.fieldInputs;

        expect(locked()).toBeTrue();
    });

    it('should lock a read-only field', () => {
        setInput('readonly', true);
        const { locked } = fixture.componentInstance.fieldInputs;

        expect(locked()).toBeTrue();
    });
});
