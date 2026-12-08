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

import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { MatInput } from '@angular/material/input';
import { MatTimepicker } from '@angular/material/timepicker';
import { By } from '@angular/platform-browser';
import { NoopTranslateModule } from '../../../../../src/lib/testing/noop-translate.module';
import { DateFieldValue } from '../../definition/form-definition.interface';
import { typeInto } from '../testing/widget-testing.mock';
import { SignalDateTimeInputControlComponent } from './date-time-input-control.component';
import { TYPING_PAUSE_MS } from './typing-pause';

describe('SignalDateTimeInputControlComponent', () => {
    const dayInput = (fixture: ComponentFixture<SignalDateTimeInputControlComponent>): HTMLInputElement =>
        fixture.nativeElement.querySelector('[data-automation-id="adf-date-time-widget-day-input"]');
    const timeInput = (fixture: ComponentFixture<SignalDateTimeInputControlComponent>): HTMLInputElement =>
        fixture.nativeElement.querySelector('[data-automation-id="adf-date-time-widget-time-input"]');
    const valueTime = (fixture: ComponentFixture<SignalDateTimeInputControlComponent>): number | undefined => {
        const value = fixture.componentInstance.value();
        return value instanceof Date ? value.getTime() : undefined;
    };

    const createControl = (value: DateFieldValue): ComponentFixture<SignalDateTimeInputControlComponent> => {
        const fixture = TestBed.createComponent(SignalDateTimeInputControlComponent);
        fixture.componentRef.setInput('inputId', 'meeting');
        fixture.componentRef.setInput('value', value);
        return fixture;
    };

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [NoopTranslateModule] });
    });

    it('should show the day and the time of the value', () => {
        const fixture = createControl(new Date(2024, 2, 15, 10, 30));
        fixture.detectChanges();
        fixture.detectChanges();
        const shownDay = dayInput(fixture).value;
        const shownTime = timeInput(fixture).value;

        expect(shownDay).toBe('15-03-2024');
        expect(shownTime).toBe('10:30');
    });

    it('should show empty inputs when the value is missing', () => {
        const fixture = createControl(null);
        fixture.detectChanges();
        const shownDay = dayInput(fixture).value;
        const shownTime = timeInput(fixture).value;

        expect(shownDay).toBe('');
        expect(shownTime).toBe('');
    });

    it('should show empty inputs when the value is text', () => {
        const fixture = createControl('Ada');
        fixture.detectChanges();
        const shownDay = dayInput(fixture).value;

        expect(shownDay).toBe('');
    });

    it('should show a day and a time the value changes to from outside', () => {
        const fixture = createControl(null);
        fixture.detectChanges();

        fixture.componentRef.setInput('value', new Date(2025, 0, 2, 16, 5));
        fixture.detectChanges();
        fixture.detectChanges();
        const shownDay = dayInput(fixture).value;
        const shownTime = timeInput(fixture).value;

        expect(shownDay).toBe('02-01-2025');
        expect(shownTime).toBe('16:05');
    });

    it('should write a typed day as its midnight', fakeAsync(() => {
        const fixture = createControl(null);
        fixture.detectChanges();

        typeInto(dayInput(fixture), '15-03-2024');
        tick(TYPING_PAUSE_MS);
        const value = fixture.componentInstance.value();

        expect(value).toEqual(new Date(2024, 2, 15));
    }));

    it('should write the typed day and time as one value', fakeAsync(() => {
        const fixture = createControl(null);
        fixture.detectChanges();

        typeInto(dayInput(fixture), '15-03-2024');
        typeInto(timeInput(fixture), '10:30');
        tick(TYPING_PAUSE_MS);
        const value = fixture.componentInstance.value();

        expect(value).toEqual(new Date(2024, 2, 15, 10, 30));
    }));

    it('should write a time without a day as an invalid date', fakeAsync(() => {
        const fixture = createControl(null);
        fixture.detectChanges();

        typeInto(timeInput(fixture), '10:30');
        tick(TYPING_PAUSE_MS);
        const time = valueTime(fixture);

        expect(time).toBeNaN();
    }));

    it('should write text that is not a day as an invalid date', fakeAsync(() => {
        const fixture = createControl(null);
        fixture.detectChanges();

        typeInto(dayInput(fixture), 'Ada');
        tick(TYPING_PAUSE_MS);
        const time = valueTime(fixture);

        expect(time).toBeNaN();
    }));

    it('should write text that is not a day as an invalid date once the input changes', () => {
        const fixture = createControl(null);
        fixture.detectChanges();

        typeInto(dayInput(fixture), 'Ada');
        dayInput(fixture).dispatchEvent(new Event('change'));
        const time = valueTime(fixture);

        expect(time).toBeNaN();
    });

    it('should write no value when the typed day is cleared and there is no time', () => {
        const fixture = createControl(null);
        fixture.detectChanges();
        typeInto(dayInput(fixture), '15-03-2024');

        typeInto(dayInput(fixture), '');
        const value = fixture.componentInstance.value();

        expect(value).toBeNull();
    });

    it('should mark the control touched once the user leaves the day', () => {
        const fixture = createControl(null);
        fixture.detectChanges();

        dayInput(fixture).dispatchEvent(new Event('blur'));
        const touched = fixture.componentInstance.touched();

        expect(touched).toBeTrue();
    });

    it('should mark the control touched once the user leaves the time', () => {
        const fixture = createControl(null);
        fixture.detectChanges();

        timeInput(fixture).dispatchEvent(new Event('blur'));
        const touched = fixture.componentInstance.touched();

        expect(touched).toBeTrue();
    });

    it('should disable both inputs while the control is disabled', () => {
        const fixture = createControl(null);
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        const dayDisabled = dayInput(fixture).disabled;
        const timeDisabled = timeInput(fixture).disabled;

        expect(dayDisabled).toBeTrue();
        expect(timeDisabled).toBeTrue();
    });

    it('should disable both inputs while the control is read-only', () => {
        const fixture = createControl(null);
        fixture.componentRef.setInput('readonly', true);
        fixture.detectChanges();
        const dayDisabled = dayInput(fixture).disabled;
        const timeDisabled = timeInput(fixture).disabled;

        expect(dayDisabled).toBeTrue();
        expect(timeDisabled).toBeTrue();
    });

    it('should leave both inputs enabled while the control is neither disabled nor read-only', () => {
        const fixture = createControl(null);
        fixture.detectChanges();
        const dayDisabled = dayInput(fixture).disabled;
        const timeDisabled = timeInput(fixture).disabled;

        expect(dayDisabled).toBeFalse();
        expect(timeDisabled).toBeFalse();
    });

    it('should name the time input after the label and the time format', () => {
        const fixture = createControl(null);
        fixture.componentRef.setInput('label', 'Meeting');
        fixture.detectChanges();
        const ariaLabel = timeInput(fixture).getAttribute('aria-label');
        const placeholder = timeInput(fixture).placeholder;

        expect(ariaLabel).toBe('Meeting HH:mm');
        expect(placeholder).toBe('HH:mm');
    });

    it('should show the tooltip on the time input as well', () => {
        const fixture = createControl(null);
        fixture.componentRef.setInput('tooltip', 'Pick the meeting time');
        fixture.detectChanges();
        const tooltip = timeInput(fixture).title;

        expect(tooltip).toBe('Pick the meeting time');
    });

    it('should mark the day required while the control is required', () => {
        const fixture = createControl(null);
        fixture.componentRef.setInput('required', true);
        fixture.detectChanges();
        const required = dayInput(fixture).required;

        expect(required).toBeTrue();
    });

    it('should put both Material inputs in error once the control has an error', () => {
        const fixture = createControl(null);
        fixture.componentRef.setInput('error', { key: 'FORM.FIELD.REQUIRED' });
        fixture.detectChanges();
        const errorStates = fixture.debugElement.queryAll(By.directive(MatInput)).map((element) => element.injector.get(MatInput).errorState);

        expect(errorStates).toEqual([true, true]);
    });

    it('should show the error it is given', () => {
        const fixture = createControl(null);
        fixture.componentRef.setInput('error', { key: 'FORM.FIELD.REQUIRED' });
        fixture.detectChanges();
        fixture.detectChanges();
        const errorText = fixture.nativeElement.querySelector('.adf-error-text')?.textContent?.trim();

        expect(errorText).toBe('FORM.FIELD.REQUIRED');
    });

    it('should hold the typed day and time back until the user stops typing', fakeAsync(() => {
        const fixture = createControl(null);
        fixture.detectChanges();

        typeInto(dayInput(fixture), '15-03-2024');
        typeInto(timeInput(fixture), '10:30');
        tick(TYPING_PAUSE_MS - 1);
        const valueWhileTyping = fixture.componentInstance.value();
        tick(1);
        const valueAfterPause = fixture.componentInstance.value();

        expect(valueWhileTyping).toBeNull();
        expect(valueAfterPause).toEqual(new Date(2024, 2, 15, 10, 30));
    }));

    it('should write the typed day at once when the user leaves the input', fakeAsync(() => {
        const fixture = createControl(null);
        fixture.detectChanges();

        typeInto(dayInput(fixture), '15-03-2024');
        dayInput(fixture).dispatchEvent(new Event('blur'));
        const value = fixture.componentInstance.value();

        expect(value).toEqual(new Date(2024, 2, 15));
    }));

    it('should write the typed time at once when the time panel closes', fakeAsync(() => {
        const fixture = createControl(new Date(2024, 2, 15, 9, 0));
        fixture.detectChanges();
        fixture.detectChanges();

        typeInto(timeInput(fixture), '10:30');
        fixture.debugElement.query(By.directive(MatTimepicker)).injector.get(MatTimepicker).closed.emit();
        const value = fixture.componentInstance.value();

        expect(value).toEqual(new Date(2024, 2, 15, 10, 30));
    }));

    it('should keep the value it has when the typed day and time are the same', fakeAsync(() => {
        const value = new Date(2024, 2, 15, 10, 30);
        const fixture = createControl(value);
        fixture.detectChanges();
        fixture.detectChanges();

        typeInto(dayInput(fixture), '15-03-2024');
        dayInput(fixture).dispatchEvent(new Event('blur'));
        const valueAfterTyping = fixture.componentInstance.value();

        expect(valueAfterTyping).toBe(value);
    }));
});
