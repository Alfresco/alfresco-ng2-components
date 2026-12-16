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
import { ComponentFixture, fakeAsync, TestBed } from '@angular/core/testing';
import { MatDatepickerInputHarness } from '@angular/material/datepicker/testing';
import { MatTimepickerInputHarness } from '@angular/material/timepicker/testing';
import { NoopTranslateModule } from '../../../../../../src/lib/testing/noop-translate.module';
import { createFieldsForm, errorText, letPickerTypingPause, renderWidget, typeInto } from '../../testing/widget-testing.mock';
import { SignalDateTimeWidgetComponent } from './date-time-widget.component';

describe('SignalDateTimeWidgetComponent', () => {
    const dayInput = (element: HTMLElement): HTMLInputElement => element.querySelector('[data-automation-id="adf-date-time-widget-day-input"]');
    const timeInput = (element: HTMLElement): HTMLInputElement => element.querySelector('[data-automation-id="adf-date-time-widget-time-input"]');
    const detectChangesTwice = (fixture: ComponentFixture<SignalDateTimeWidgetComponent>): void => {
        fixture.detectChanges();
        fixture.detectChanges();
    };

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [NoopTranslateModule] });
    });

    it('should submit the typed day and time as one datetime', fakeAsync(() => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeInto(dayInput(fixture.nativeElement), '15-03-2024');
        typeInto(timeInput(fixture.nativeElement), '10:30 AM');
        letPickerTypingPause(fixture);
        const submittedDatetime = form.submittedValues()['meeting'];

        expect(submittedDatetime).toBe(new Date(2024, 2, 15, 10, 30).toISOString());
    }));

    it('should hold a typed datetime back until the user stops typing', fakeAsync(() => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeInto(dayInput(fixture.nativeElement), '15-03-2024');
        fixture.detectChanges();
        const submittedWhileTyping = form.submittedValues()['meeting'];
        letPickerTypingPause(fixture);
        const submittedAfterPause = form.submittedValues()['meeting'];

        expect(submittedWhileTyping).toBeNull();
        expect(submittedAfterPause).toBe(new Date(2024, 2, 15).toISOString());
    }));

    it('should keep the day when a time is picked from the timepicker', async () => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime', value: '2024-03-15 10:30 AM' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        const timePicker = await TestbedHarnessEnvironment.loader(fixture).getHarness(
            MatTimepickerInputHarness.with({ selector: '[data-automation-id="adf-date-time-widget-time-input"]' })
        );

        await timePicker.openTimepicker();
        await (await timePicker.getTimepicker()).selectOption({ text: '02:00 PM' });
        const submittedDatetime = form.submittedValues()['meeting'];

        expect(submittedDatetime).toBe(new Date(2024, 2, 15, 14, 0).toISOString());
    });

    it('should take a day without a time as its midnight', fakeAsync(() => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeInto(dayInput(fixture.nativeElement), '15-03-2024');
        letPickerTypingPause(fixture);
        const submittedDatetime = form.submittedValues()['meeting'];

        expect(submittedDatetime).toBe(new Date(2024, 2, 15).toISOString());
    }));

    it('should reject a time without a day', fakeAsync(() => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeInto(timeInput(fixture.nativeElement), '10:30 AM');
        letPickerTypingPause(fixture);
        const valid = form.valid();
        const submittedDatetime = form.submittedValues()['meeting'];

        expect(valid).toBeFalse();
        expect(submittedDatetime).toBeNull();
    }));

    it('should show the initial datetime in both inputs', () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime', value: '2024-03-15 10:30 AM' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        fixture.detectChanges();
        const shownDay = dayInput(fixture.nativeElement).value;
        const shownTime = timeInput(fixture.nativeElement).value;

        expect(shownDay).toBe('15-3-2024');
        expect(shownTime).toBe('10:30 AM');
    });

    it('should show the initial datetime in the display format of the field', () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime', value: '2024-03-15 02:45 PM', dateDisplayFormat: 'DD/MM/YYYY HH:mm' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        fixture.detectChanges();
        const shownDay = dayInput(fixture.nativeElement).value;
        const shownTime = timeInput(fixture.nativeElement).value;

        expect(shownDay).toBe('15/03/2024');
        expect(shownTime).toBe('14:45');
    });

    it('should submit a day and a time typed in the display format of the field', fakeAsync(() => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime', dateDisplayFormat: 'DD/MM/YYYY HH:mm' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeInto(dayInput(fixture.nativeElement), '15/03/2024');
        typeInto(timeInput(fixture.nativeElement), '14:45');
        letPickerTypingPause(fixture);
        const submittedDatetime = form.submittedValues()['meeting'];

        expect(submittedDatetime).toBe(new Date(2024, 2, 15, 14, 45).toISOString());
    }));

    it('should offer the times in the time format of the field', async () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime', dateDisplayFormat: 'DD/MM/YYYY HH:mm' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        const timePicker = await TestbedHarnessEnvironment.loader(fixture).getHarness(
            MatTimepickerInputHarness.with({ selector: '[data-automation-id="adf-date-time-widget-time-input"]' })
        );

        await timePicker.openTimepicker();
        const options = await (await timePicker.getTimepicker()).getOptions({ text: '14:00' });

        expect(options.length).toBe(1);
    });

    it('should open the day picker with Enter', async () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        const dayPicker = await TestbedHarnessEnvironment.loader(fixture).getHarness(
            MatDatepickerInputHarness.with({ selector: '[data-automation-id="adf-date-time-widget-day-input"]' })
        );

        dayInput(fixture.nativeElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        const calendarOpen = await dayPicker.isCalendarOpen();

        expect(calendarOpen).toBeTrue();
    });

    it('should report an empty required datetime as required', () => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime', required: true }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeInto(dayInput(fixture.nativeElement), '');
        dayInput(fixture.nativeElement).dispatchEvent(new Event('blur'));
        detectChangesTwice(fixture);
        const shownError = errorText(fixture.nativeElement);

        expect(shownError).toBe('FORM.FIELD.REQUIRED');
    });

    it('should disable both inputs of a read-only datetime', () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime', readOnly: true }]);

        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        const dayDisabled = dayInput(fixture.nativeElement).disabled;
        const timeDisabled = timeInput(fixture.nativeElement).disabled;

        expect(dayDisabled).toBeTrue();
        expect(timeDisabled).toBeTrue();
    });

    it("should keep today's datetime widget container id", () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime' }]);

        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        const container = fixture.nativeElement.querySelector('#data-time-widget');
        const holdsInput = container?.contains(dayInput(fixture.nativeElement));

        expect(container).not.toBeNull();
        expect(holdsInput).toBeTrue();
    });

    it('should show its label above the input', () => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime' }]);

        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        const labelText = fixture.nativeElement.querySelector('[data-automation-id="adf-date-time-widget-label"]')?.textContent;

        expect(labelText).toBe('Meeting (D-M-YYYY hh:mm A)');
    });

    it('should show the display format of the field in its label', () => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime', dateDisplayFormat: 'DD/MM/YYYY HH:mm' }]);

        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        const labelText = fixture.nativeElement.querySelector('[data-automation-id="adf-date-time-widget-label"]')?.textContent;

        expect(labelText).toBe('Meeting (DD/MM/YYYY HH:mm)');
    });

    it('should show its label to the left when the form asks for it', () => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime' }], { leftLabels: true });

        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        const leftLabelText = fixture.nativeElement.querySelector('label.adf-signal-form-left-label[for="meeting"]')?.textContent;

        expect(leftLabelText).toContain('Meeting');
    });
});
