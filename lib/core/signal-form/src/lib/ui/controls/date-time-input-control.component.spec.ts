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

import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { MatCalendarHarness } from '@angular/material/datepicker/testing';
import { MatInput } from '@angular/material/input';
import { By } from '@angular/platform-browser';
import { NoopTranslateModule } from '../../../../../src/lib/testing/noop-translate.module';
import { DateFieldValue } from '../../definition/form-definition.interface';
import { errorText, typeInto } from '../testing/widget-testing.mock';
import { SignalDateTimeInputControlComponent } from './date-time-input-control.component';
import { TYPING_PAUSE_MS } from './typing-pause';

describe('SignalDateTimeInputControlComponent', () => {
    const dateTimeInput = (fixture: ComponentFixture<SignalDateTimeInputControlComponent>): HTMLInputElement =>
        fixture.nativeElement.querySelector('[data-automation-id="adf-date-time-widget-input"]');
    const pickerToggle = (fixture: ComponentFixture<SignalDateTimeInputControlComponent>): HTMLButtonElement =>
        fixture.nativeElement.querySelector('[data-automation-id="adf-date-time-widget-picker"]');
    const valueTime = (fixture: ComponentFixture<SignalDateTimeInputControlComponent>): number | undefined => {
        const value = fixture.componentInstance.value();
        return value instanceof Date ? value.getTime() : undefined;
    };
    const calendarOf = (fixture: ComponentFixture<SignalDateTimeInputControlComponent>): Promise<MatCalendarHarness> =>
        TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(MatCalendarHarness);
    const clickInPicker = async (fixture: ComponentFixture<SignalDateTimeInputControlComponent>, automationId: string): Promise<void> => {
        document.querySelector<HTMLElement>(`[data-automation-id="${automationId}"]`).click();
        await fixture.whenStable();
    };
    const openPicker = async (fixture: ComponentFixture<SignalDateTimeInputControlComponent>): Promise<void> => {
        pickerToggle(fixture).click();
        await fixture.whenStable();
    };

    const createControl = (value: DateFieldValue, displayFormat: string | null = null): ComponentFixture<SignalDateTimeInputControlComponent> => {
        const fixture = TestBed.createComponent(SignalDateTimeInputControlComponent);
        fixture.componentRef.setInput('inputId', 'meeting');
        fixture.componentRef.setInput('value', value);
        fixture.componentRef.setInput('displayFormat', displayFormat);
        return fixture;
    };

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [NoopTranslateModule] });
    });

    it('should show the value in one input, in the default format', () => {
        const fixture = createControl(new Date(2024, 2, 15, 10, 30));
        fixture.detectChanges();
        fixture.detectChanges();

        expect(dateTimeInput(fixture).value).toBe('15-03-2024 10:30');
    });

    it('should show the value in the display format of the field', () => {
        const fixture = createControl(new Date(2024, 2, 15, 14, 45), 'D-M-YYYY hh:mm A');
        fixture.detectChanges();
        fixture.detectChanges();

        expect(dateTimeInput(fixture).value).toBe('15-3-2024 02:45 PM');
    });

    it('should show an empty input when the value is missing', () => {
        const fixture = createControl(null);
        fixture.detectChanges();
        fixture.detectChanges();

        expect(dateTimeInput(fixture).value).toBe('');
    });

    it('should show an empty input when the value is text', () => {
        const fixture = createControl('not a date');
        fixture.detectChanges();
        fixture.detectChanges();

        expect(dateTimeInput(fixture).value).toBe('');
    });

    it('should show a value the field changes to from outside', () => {
        const fixture = createControl(null);
        fixture.detectChanges();
        fixture.componentInstance.value.set(new Date(2024, 2, 15, 10, 30));
        fixture.detectChanges();
        fixture.detectChanges();

        expect(dateTimeInput(fixture).value).toBe('15-03-2024 10:30');
    });

    it('should write the typed day and time as one value', fakeAsync(() => {
        const fixture = createControl(null);
        fixture.detectChanges();

        typeInto(dateTimeInput(fixture), '15-03-2024 10:30');
        tick(TYPING_PAUSE_MS);

        expect(valueTime(fixture)).toBe(new Date(2024, 2, 15, 10, 30).getTime());
    }));

    it('should write a typed time in the display format of the field', fakeAsync(() => {
        const fixture = createControl(null, 'D-M-YYYY hh:mm A');
        fixture.detectChanges();

        typeInto(dateTimeInput(fixture), '15-3-2024 02:45 PM');
        tick(TYPING_PAUSE_MS);

        expect(valueTime(fixture)).toBe(new Date(2024, 2, 15, 14, 45).getTime());
    }));

    it('should write a typed day without a time as its midnight', fakeAsync(() => {
        const fixture = createControl(null);
        fixture.detectChanges();

        typeInto(dateTimeInput(fixture), '15-03-2024');
        tick(TYPING_PAUSE_MS);

        expect(valueTime(fixture)).toBe(new Date(2024, 2, 15).getTime());
    }));

    it('should write text that is not a day and time as an invalid date', fakeAsync(() => {
        const fixture = createControl(null);
        fixture.detectChanges();

        typeInto(dateTimeInput(fixture), 'tomorrow');
        tick(TYPING_PAUSE_MS);

        expect(valueTime(fixture)).toBeNaN();
    }));

    it('should keep the typed text while it is written', fakeAsync(() => {
        const fixture = createControl(null);
        fixture.detectChanges();

        typeInto(dateTimeInput(fixture), '15-3-2024 10:30');
        tick(TYPING_PAUSE_MS);
        fixture.detectChanges();

        expect(dateTimeInput(fixture).value).toBe('15-3-2024 10:30');
    }));

    it('should write no value when the typed text is cleared', fakeAsync(() => {
        const fixture = createControl(new Date(2024, 2, 15, 10, 30));
        fixture.detectChanges();

        typeInto(dateTimeInput(fixture), '');
        tick(TYPING_PAUSE_MS);

        expect(fixture.componentInstance.value()).toBeNull();
    }));

    it('should hold the typed text back until the user stops typing', fakeAsync(() => {
        const fixture = createControl(null);
        fixture.detectChanges();

        typeInto(dateTimeInput(fixture), '15-03-2024 10:30');
        tick(TYPING_PAUSE_MS - 1);
        const valueWhileTyping = fixture.componentInstance.value();
        tick(1);

        expect(valueWhileTyping).toBeNull();
        expect(valueTime(fixture)).toBe(new Date(2024, 2, 15, 10, 30).getTime());
    }));

    it('should keep the value it has when the typed text is the same', fakeAsync(() => {
        const value = new Date(2024, 2, 15, 10, 30);
        const fixture = createControl(value);
        fixture.detectChanges();

        typeInto(dateTimeInput(fixture), '15-03-2024 10:30');
        tick(TYPING_PAUSE_MS);

        expect(fixture.componentInstance.value()).toBe(value);
    }));

    it('should mark the control touched once the user leaves the input', () => {
        const fixture = createControl(null);
        fixture.detectChanges();

        dateTimeInput(fixture).dispatchEvent(new Event('blur'));

        expect(fixture.componentInstance.touched()).toBeTrue();
    });

    it('should disable the input and the picker button while the control is disabled', () => {
        const fixture = createControl(null);
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();

        expect(dateTimeInput(fixture).disabled).toBeTrue();
        expect(pickerToggle(fixture).disabled).toBeTrue();
    });

    it('should disable the input and the picker button while the control is read-only', () => {
        const fixture = createControl(null);
        fixture.componentRef.setInput('readonly', true);
        fixture.detectChanges();

        expect(dateTimeInput(fixture).disabled).toBeTrue();
        expect(pickerToggle(fixture).disabled).toBeTrue();
    });

    it('should leave the input and the picker button enabled otherwise', () => {
        const fixture = createControl(null);
        fixture.detectChanges();

        expect(dateTimeInput(fixture).disabled).toBeFalse();
        expect(pickerToggle(fixture).disabled).toBeFalse();
    });

    it('should show the tooltip on the input', () => {
        const fixture = createControl(null);
        fixture.componentRef.setInput('tooltip', 'Pick a time');
        fixture.detectChanges();

        expect(dateTimeInput(fixture).title).toBe('Pick a time');
    });

    it('should mark the input required while the control is required', () => {
        const fixture = createControl(null);
        fixture.componentRef.setInput('required', true);
        fixture.detectChanges();

        expect(dateTimeInput(fixture).required).toBeTrue();
    });

    it('should put the Material input in error once the control has an error', () => {
        const fixture = createControl(null);
        fixture.componentRef.setInput('error', { key: 'FORM.FIELD.REQUIRED' });
        fixture.detectChanges();
        fixture.detectChanges();
        const inputErrorState = fixture.debugElement.query(By.directive(MatInput)).injector.get(MatInput).errorState;

        expect(inputErrorState).toBeTrue();
    });

    it('should show the error it is given', () => {
        const fixture = createControl(null);
        fixture.componentRef.setInput('error', { key: 'FORM.FIELD.REQUIRED' });
        fixture.detectChanges();
        fixture.detectChanges();
        const shownError = errorText(fixture.nativeElement);

        expect(shownError).toBe('FORM.FIELD.REQUIRED');
    });

    it('should write the picked day and time and show them', async () => {
        const fixture = createControl(new Date(2024, 2, 15, 10, 30));
        fixture.detectChanges();

        await openPicker(fixture);
        await (await calendarOf(fixture)).selectCell({ text: '20' });
        await clickInPicker(fixture, 'adf-date-time-picker-ok');
        fixture.detectChanges();

        expect(valueTime(fixture)).toBe(new Date(2024, 2, 20, 10, 30).getTime());
        expect(dateTimeInput(fixture).value).toBe('20-03-2024 10:30');
    });

    it('should open the picker with Enter', async () => {
        const fixture = createControl(null);
        fixture.detectChanges();

        dateTimeInput(fixture).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        await fixture.whenStable();
        const pickerOpen = document.querySelector('adf-signal-date-time-picker-panel') !== null;
        await clickInPicker(fixture, 'adf-date-time-picker-cancel');

        expect(pickerOpen).toBeTrue();
    });

    it('should start the picker from the text the user typed', async () => {
        const fixture = createControl(null);
        fixture.detectChanges();

        typeInto(dateTimeInput(fixture), '15-03-2024 10:30');
        await openPicker(fixture);
        await clickInPicker(fixture, 'adf-date-time-picker-ok');
        fixture.detectChanges();

        expect(valueTime(fixture)).toBe(new Date(2024, 2, 15, 10, 30).getTime());
    });

    it('should keep the value and mark the control touched when the picker is cancelled', async () => {
        const value = new Date(2024, 2, 15, 10, 30);
        const fixture = createControl(value);
        fixture.detectChanges();

        await openPicker(fixture);
        await clickInPicker(fixture, 'adf-date-time-picker-cancel');

        expect(fixture.componentInstance.value()).toBe(value);
        expect(fixture.componentInstance.touched()).toBeTrue();
    });

    it('should close the picker without a value when the user clicks outside of it', async () => {
        const value = new Date(2024, 2, 15, 10, 30);
        const fixture = createControl(value);
        fixture.detectChanges();

        await openPicker(fixture);
        document.querySelector<HTMLElement>('.cdk-overlay-backdrop').click();
        await fixture.whenStable();

        expect(document.querySelector('adf-signal-date-time-picker-panel')).toBeNull();
        expect(fixture.componentInstance.value()).toBe(value);
        expect(fixture.componentInstance.touched()).toBeTrue();
    });

    it('should close the picker without a value on Escape', async () => {
        const value = new Date(2024, 2, 15, 10, 30);
        const fixture = createControl(value);
        fixture.detectChanges();

        await openPicker(fixture);
        document.querySelector('adf-signal-date-time-picker-panel').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await fixture.whenStable();

        expect(document.querySelector('adf-signal-date-time-picker-panel')).toBeNull();
        expect(fixture.componentInstance.value()).toBe(value);
    });

    it('should not open a second picker while one is open', async () => {
        const fixture = createControl(null);
        fixture.detectChanges();

        await openPicker(fixture);
        await openPicker(fixture);

        expect(document.querySelectorAll('adf-signal-date-time-picker-panel').length).toBe(1);
    });

    it('should not open the picker while the control is read-only', async () => {
        const fixture = createControl(null);
        fixture.componentRef.setInput('readonly', true);
        fixture.detectChanges();

        dateTimeInput(fixture).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        await fixture.whenStable();

        expect(document.querySelector('adf-signal-date-time-picker-panel')).toBeNull();
    });
});
