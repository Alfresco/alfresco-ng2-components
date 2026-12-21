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
import { MatCalendarHarness } from '@angular/material/datepicker/testing';
import { NoopTranslateModule } from '../../../../../../src/lib/testing/noop-translate.module';
import { createFieldsForm, errorText, letPickerTypingPause, renderWidget, typeInto } from '../../testing/widget-testing.mock';
import { SignalDateTimeWidgetComponent } from './date-time-widget.component';

describe('SignalDateTimeWidgetComponent', () => {
    const dateTimeInput = (element: HTMLElement): HTMLInputElement => element.querySelector('[data-automation-id="adf-date-time-widget-input"]');
    const pickerToggle = (element: HTMLElement): HTMLButtonElement => element.querySelector('[data-automation-id="adf-date-time-widget-picker"]');
    const clickInPicker = async (fixture: ComponentFixture<SignalDateTimeWidgetComponent>, automationId: string): Promise<void> => {
        document.querySelector<HTMLElement>(`[data-automation-id="${automationId}"]`).click();
        await fixture.whenStable();
    };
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

        typeInto(dateTimeInput(fixture.nativeElement), '15-3-2024 10:30 AM');
        letPickerTypingPause(fixture);
        const submittedDatetime = form.submittedValues()['meeting'];

        expect(submittedDatetime).toBe(new Date(2024, 2, 15, 10, 30).toISOString());
    }));

    it('should hold a typed datetime back until the user stops typing', fakeAsync(() => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeInto(dateTimeInput(fixture.nativeElement), '15-3-2024 10:30 AM');
        fixture.detectChanges();
        const submittedWhileTyping = form.submittedValues()['meeting'];
        letPickerTypingPause(fixture);
        const submittedAfterPause = form.submittedValues()['meeting'];

        expect(submittedWhileTyping).toBeNull();
        expect(submittedAfterPause).toBe(new Date(2024, 2, 15, 10, 30).toISOString());
    }));

    it('should take a day without a time as its midnight', fakeAsync(() => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeInto(dateTimeInput(fixture.nativeElement), '15-03-2024');
        letPickerTypingPause(fixture);
        const submittedDatetime = form.submittedValues()['meeting'];

        expect(submittedDatetime).toBe(new Date(2024, 2, 15).toISOString());
    }));

    it('should reject a time without a day', fakeAsync(() => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeInto(dateTimeInput(fixture.nativeElement), '10:30 AM');
        letPickerTypingPause(fixture);
        const valid = form.valid();
        const submittedDatetime = form.submittedValues()['meeting'];

        expect(valid).toBeFalse();
        expect(submittedDatetime).toBeNull();
    }));

    it('should show the initial datetime in the one input', () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime', value: '2024-03-15 10:30 AM' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        fixture.detectChanges();

        expect(dateTimeInput(fixture.nativeElement).value).toBe('15-3-2024 10:30 AM');
    });

    it('should show the initial datetime in the display format of the field', () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime', value: '2024-03-15 02:45 PM', dateDisplayFormat: 'DD/MM/YYYY HH:mm' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        fixture.detectChanges();

        expect(dateTimeInput(fixture.nativeElement).value).toBe('15/03/2024 14:45');
    });

    it('should submit a datetime typed in the display format of the field', fakeAsync(() => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime', dateDisplayFormat: 'DD/MM/YYYY HH:mm' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeInto(dateTimeInput(fixture.nativeElement), '15/03/2024 14:45');
        letPickerTypingPause(fixture);
        const submittedDatetime = form.submittedValues()['meeting'];

        expect(submittedDatetime).toBe(new Date(2024, 2, 15, 14, 45).toISOString());
    }));

    it('should submit the day and the time picked in the picker', async () => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime', value: '2024-03-15 10:30 AM' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        pickerToggle(fixture.nativeElement).click();
        await fixture.whenStable();
        await (await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(MatCalendarHarness)).selectCell({ text: '20' });
        await clickInPicker(fixture, 'adf-date-time-picker-pm');
        await clickInPicker(fixture, 'adf-date-time-picker-ok');
        const submittedDatetime = form.submittedValues()['meeting'];

        expect(submittedDatetime).toBe(new Date(2024, 2, 20, 22, 30).toISOString());
    });

    it('should open the picker with Enter', async () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        dateTimeInput(fixture.nativeElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        await fixture.whenStable();
        const pickerOpen = document.querySelector('adf-signal-date-time-picker-panel') !== null;
        await clickInPicker(fixture, 'adf-date-time-picker-cancel');

        expect(pickerOpen).toBeTrue();
    });

    it('should report an empty required datetime as required', () => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime', required: true }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeInto(dateTimeInput(fixture.nativeElement), '');
        dateTimeInput(fixture.nativeElement).dispatchEvent(new Event('blur'));
        detectChangesTwice(fixture);
        const shownError = errorText(fixture.nativeElement);

        expect(shownError).toBe('FORM.FIELD.REQUIRED');
    });

    it('should disable the input and the picker button of a read-only datetime', () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime', readOnly: true }]);

        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        expect(dateTimeInput(fixture.nativeElement).disabled).toBeTrue();
        expect(pickerToggle(fixture.nativeElement).disabled).toBeTrue();
    });

    it("should keep today's datetime widget container id", () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime' }]);

        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        const container = fixture.nativeElement.querySelector('#data-time-widget');
        const holdsInput = container?.contains(dateTimeInput(fixture.nativeElement));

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

    const typeAndSettle = (fixture: ComponentFixture<SignalDateTimeWidgetComponent>, text: string): void => {
        typeInto(dateTimeInput(fixture.nativeElement), text);
        letPickerTypingPause(fixture);
        dateTimeInput(fixture.nativeElement).dispatchEvent(new Event('blur'));
        detectChangesTwice(fixture);
    };

    it('should report text that is no datetime and submit no datetime', fakeAsync(() => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeAndSettle(fixture, 'Ada');
        const shownText = dateTimeInput(fixture.nativeElement).value;
        const shownError = errorText(fixture.nativeElement);
        const valid = form.valid();
        const submittedDatetime = form.submittedValues()['meeting'];

        expect(shownText).toBe('Ada');
        expect(shownError).toBe('FORM.FIELD.VALIDATOR.INVALID_DATE_FORMAT');
        expect(valid).toBeFalse();
        expect(submittedDatetime).toBeNull();
    }));

    it('should report a datetime typed in another format than the one of the field', fakeAsync(() => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime', dateDisplayFormat: 'DD/MM/YYYY HH:mm' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeAndSettle(fixture, '15.03.2024 10:30');
        const shownError = errorText(fixture.nativeElement);

        expect(shownError).toBe('FORM.FIELD.VALIDATOR.INVALID_DATE_FORMAT');
    }));

    it('should accept an empty datetime when it is not required', fakeAsync(() => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeAndSettle(fixture, '');
        const valid = form.valid();
        const shownError = errorText(fixture.nativeElement);

        expect(valid).toBeTrue();
        expect(shownError).toBeUndefined();
    }));

    it('should become valid again when the user clears a wrong datetime of a field that is not required', fakeAsync(() => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeAndSettle(fixture, 'Ada');
        const validWhileWrong = form.valid();
        typeAndSettle(fixture, '');
        const validOnceCleared = form.valid();
        const shownError = errorText(fixture.nativeElement);

        expect(validWhileWrong).toBeFalse();
        expect(validOnceCleared).toBeTrue();
        expect(shownError).toBeUndefined();
    }));

    it('should show a datetime given as an ISO date in the display format of the field', () => {
        const isoDatetime = new Date(2024, 2, 15, 14, 45).toISOString();
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime', value: isoDatetime, dateDisplayFormat: 'DD/MM/YYYY HH:mm' }]);

        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        expect(dateTimeInput(fixture.nativeElement).value).toBe('15/03/2024 14:45');
    });

    it('should show a datetime that a rule sets after the widget is shown', () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        form.setValue('meeting', new Date(2025, 0, 2, 9, 5));
        fixture.detectChanges();

        expect(dateTimeInput(fixture.nativeElement).value).toBe('2-1-2025 09:05 AM');
    });

    it('should keep the initial datetime in the submitted values without the user touching it', () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime', value: '2024-03-15 10:30 AM' }]);

        renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        const submittedDatetime = form.submittedValues()['meeting'];

        expect(submittedDatetime).toBe(new Date(2024, 2, 15, 10, 30).toISOString());
    });

    it('should report a datetime before its minimum', fakeAsync(() => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime', minValue: '2024-03-15 10:00 AM' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeAndSettle(fixture, '15-3-2024 09:00 AM');
        const shownError = errorText(fixture.nativeElement);

        expect(shownError).toBe('FORM.FIELD.VALIDATOR.NOT_LESS_THAN');
    }));

    it('should report a datetime after its maximum', fakeAsync(() => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime', maxValue: '2024-03-15 10:00 AM' }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        typeAndSettle(fixture, '15-3-2024 11:00 AM');
        const shownError = errorText(fixture.nativeElement);

        expect(shownError).toBe('FORM.FIELD.VALIDATOR.NOT_GREATER_THAN');
    }));

    it('should not let the picker choose a day outside the range of the field', async () => {
        const form = createFieldsForm([
            { id: 'meeting', type: 'datetime', value: '2024-03-15 10:30 AM', minValue: '2024-03-10 12:00 AM', maxValue: '2024-03-20 11:59 PM' }
        ]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        pickerToggle(fixture.nativeElement).click();
        await fixture.whenStable();
        const calendar = await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(MatCalendarHarness);
        const disabledCells = await calendar.getCells({ disabled: true });
        await clickInPicker(fixture, 'adf-date-time-picker-cancel');

        expect(disabledCells.length).toBe(9 + 11);
    });

    it('should show the tooltip of the field on the input', () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime', tooltip: 'When it starts' }]);

        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');

        expect(dateTimeInput(fixture.nativeElement).title).toBe('When it starts');
    });

    it('should mark a required datetime as required on its input, following rules that change it', () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime', required: true }]);
        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        const requiredBefore = dateTimeInput(fixture.nativeElement).required;

        form.setRequired('meeting', false);
        fixture.detectChanges();
        const requiredAfter = dateTimeInput(fixture.nativeElement).required;

        expect(requiredBefore).toBeTrue();
        expect(requiredAfter).toBeFalse();
    });

    it('should not show the error of a required datetime before the user has touched it', () => {
        const form = createFieldsForm([{ id: 'meeting', name: 'Meeting', type: 'datetime', required: true }]);

        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        detectChangesTwice(fixture);

        expect(errorText(fixture.nativeElement)).toBeUndefined();
        expect(form.valid()).toBeFalse();
    });

    it('should add the custom classes of the field to its container, keeping its own', () => {
        const form = createFieldsForm([{ id: 'meeting', type: 'datetime', className: 'custom-one custom-two' }]);

        const fixture = renderWidget(SignalDateTimeWidgetComponent, form, 'meeting');
        const container: HTMLElement = fixture.nativeElement.querySelector('#data-time-widget');

        expect(container.classList).toContain('custom-one');
        expect(container.classList).toContain('custom-two');
        expect(container.classList).toContain('adf-date-time-widget-container');
    });
});
