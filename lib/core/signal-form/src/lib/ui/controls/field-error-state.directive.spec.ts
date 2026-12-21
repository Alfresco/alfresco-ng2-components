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

import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatInput, MatInputModule } from '@angular/material/input';
import { By } from '@angular/platform-browser';
import { FieldErrorMessage } from '../widgets/field-error-message';
import { SignalFieldErrorStateDirective } from './field-error-state.directive';

@Component({
    imports: [MatInputModule, SignalFieldErrorStateDirective],
    template: `<input matInput [adf-signal-field-error-state]="error()" />`
})
class HostComponent {
    readonly error = signal<FieldErrorMessage | null>(null);
}

describe('SignalFieldErrorStateDirective', () => {
    let fixture: ComponentFixture<HostComponent>;

    const inErrorState = (): boolean => fixture.debugElement.query(By.directive(MatInput)).injector.get(MatInput).errorState;

    beforeEach(() => {
        fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
    });

    it('should leave the input out of error state while there is no error', () => {
        const errorState = inErrorState();

        expect(errorState).toBeFalse();
    });

    it('should put the input in error state once an error arrives', () => {
        fixture.componentInstance.error.set({ key: 'FORM.FIELD.REQUIRED' });
        fixture.detectChanges();
        const errorState = inErrorState();

        expect(errorState).toBeTrue();
    });

    it('should take the input out of error state once the error is gone', () => {
        fixture.componentInstance.error.set({ key: 'FORM.FIELD.REQUIRED' });
        fixture.detectChanges();

        fixture.componentInstance.error.set(null);
        fixture.detectChanges();
        const errorState = inErrorState();

        expect(errorState).toBeFalse();
    });
});
