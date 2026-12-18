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
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DateAdapter, MAT_DATE_FORMATS } from '@angular/material/core';
import { MatCalendarHarness } from '@angular/material/datepicker/testing';
import { ADF_DATE_FORMATS, AdfDateFnsAdapter } from '@alfresco/adf-core';
import { NoopTranslateModule } from '../../../../../src/lib/testing/noop-translate.module';
import { SignalDateTimePickerPanelComponent } from './date-time-picker-panel.component';
import { DateTimePickerPanelData } from './date-time-picker-panel.interface';

interface OpenedPanel {
    fixture: ComponentFixture<SignalDateTimePickerPanelComponent>;
    picked: Date[];
    cancelledCount: () => number;
}

describe('SignalDateTimePickerPanelComponent', () => {
    let rootElement: HTMLElement;

    const inPanel = (id: string): HTMLElement => rootElement.querySelector(`[data-automation-id="${id}"]`);
    const optionButtons = (): HTMLElement[] => Array.from(rootElement.querySelectorAll<HTMLElement>('.adf-date-time-picker-option'));
    const optionTexts = (): string[] => optionButtons().map((option) => option.textContent.trim());
    const text = (id: string): string => inPanel(id).textContent.trim();

    const openPanel = async (data: Partial<DateTimePickerPanelData>): Promise<OpenedPanel> => {
        const fixture = TestBed.createComponent(SignalDateTimePickerPanelComponent);
        const picked: Date[] = [];
        let cancelled = 0;
        fixture.componentInstance.picked.subscribe((pickedValue) => picked.push(pickedValue));
        fixture.componentInstance.cancelled.subscribe(() => cancelled++);
        fixture.componentRef.setInput('data', { value: null, minDate: null, maxDate: null, twelveHour: true, minuteStep: 5, ...data });
        fixture.detectChanges();
        await fixture.whenStable();
        rootElement = fixture.nativeElement;
        return { fixture, picked, cancelledCount: () => cancelled };
    };

    const click = async (fixture: ComponentFixture<SignalDateTimePickerPanelComponent>, element: HTMLElement): Promise<void> => {
        element.click();
        fixture.detectChanges();
        await fixture.whenStable();
    };

    const calendarOf = (fixture: ComponentFixture<SignalDateTimePickerPanelComponent>): Promise<MatCalendarHarness> =>
        TestbedHarnessEnvironment.loader(fixture).getHarness(MatCalendarHarness);

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [NoopTranslateModule],
            providers: [
                { provide: MAT_DATE_FORMATS, useValue: ADF_DATE_FORMATS },
                { provide: DateAdapter, useClass: AdfDateFnsAdapter }
            ]
        });
    });

    it('should start from the given value on a twelve-hour clock', async () => {
        await openPanel({ value: new Date(2024, 2, 15, 14, 5) });

        expect(text('adf-date-time-picker-hours')).toBe('02');
        expect(text('adf-date-time-picker-minutes')).toBe('05');
        expect(text('adf-date-time-picker-date')).toBe('Mar 15, 2024');
    });

    it('should show the hour as it is on a twenty-four-hour clock', async () => {
        await openPanel({ value: new Date(2024, 2, 15, 14, 5), twelveHour: false });

        expect(text('adf-date-time-picker-hours')).toBe('14');
        expect(inPanel('adf-date-time-picker-am')).toBeNull();
    });

    it('should give the picked day and time once the user confirms', async () => {
        const { fixture, picked } = await openPanel({ value: new Date(2024, 2, 15, 10, 30) });

        await (await calendarOf(fixture)).selectCell({ text: '20' });
        fixture.detectChanges();
        const hourOptions = optionTexts();
        await click(fixture, optionButtons()[2]);
        await click(fixture, optionButtons()[6]);
        await click(fixture, inPanel('adf-date-time-picker-ok'));

        expect(hourOptions).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']);
        expect(picked).toEqual([new Date(2024, 2, 20, 3, 30)]);
    });

    it('should move on to the minutes once an hour is picked', async () => {
        const { fixture } = await openPanel({ value: new Date(2024, 2, 15, 10, 30) });

        await click(fixture, inPanel('adf-date-time-picker-hours'));
        await click(fixture, optionButtons()[1]);
        const minuteOptions = optionTexts();

        expect(minuteOptions).toEqual(['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55']);
    });

    it('should turn the time into the afternoon with PM', async () => {
        const { fixture, picked } = await openPanel({ value: new Date(2024, 2, 15, 10, 30) });

        await click(fixture, inPanel('adf-date-time-picker-pm'));
        await click(fixture, inPanel('adf-date-time-picker-ok'));

        expect(picked).toEqual([new Date(2024, 2, 15, 22, 30)]);
    });

    it('should turn the time into the morning with AM', async () => {
        const { fixture, picked } = await openPanel({ value: new Date(2024, 2, 15, 14, 30) });

        await click(fixture, inPanel('adf-date-time-picker-am'));
        await click(fixture, inPanel('adf-date-time-picker-ok'));

        expect(picked).toEqual([new Date(2024, 2, 15, 2, 30)]);
    });

    it('should tell it was cancelled and give no value when the user cancels', async () => {
        const { fixture, picked, cancelledCount } = await openPanel({ value: new Date(2024, 2, 15, 10, 30) });

        await click(fixture, inPanel('adf-date-time-picker-cancel'));

        expect(cancelledCount()).toBe(1);
        expect(picked).toEqual([]);
    });

    it('should not let the user pick a day outside the range', async () => {
        const { fixture } = await openPanel({ value: new Date(2024, 2, 15), minDate: new Date(2024, 2, 10), maxDate: new Date(2024, 2, 20) });
        const disabledCells = await (await calendarOf(fixture)).getCells({ disabled: true });

        expect(disabledCells.length).toBe(9 + 11);
    });

    it('should start from today when there is no value', async () => {
        const { fixture, picked } = await openPanel({ value: null, twelveHour: false });
        const today = new Date();

        await click(fixture, inPanel('adf-date-time-picker-ok'));

        expect(picked[0].getFullYear()).toBe(today.getFullYear());
        expect(picked[0].getMonth()).toBe(today.getMonth());
        expect(picked[0].getDate()).toBe(today.getDate());
        expect(picked[0].getSeconds()).toBe(0);
    });

    it('should give midnight for 12 on the morning and noon for 12 on the afternoon', async () => {
        const { fixture, picked } = await openPanel({ value: new Date(2024, 2, 15, 10, 30) });

        await click(fixture, inPanel('adf-date-time-picker-hours'));
        await click(fixture, optionButtons()[11]);
        await click(fixture, inPanel('adf-date-time-picker-ok'));
        await click(fixture, inPanel('adf-date-time-picker-pm'));
        await click(fixture, inPanel('adf-date-time-picker-ok'));

        expect(picked).toEqual([new Date(2024, 2, 15, 0, 30), new Date(2024, 2, 15, 12, 30)]);
    });

    it('should list the hours from 00 to 23 on a twenty-four-hour clock', async () => {
        const { fixture } = await openPanel({ value: new Date(2024, 2, 15, 14, 5), twelveHour: false });

        await click(fixture, inPanel('adf-date-time-picker-hours'));
        const hourOptions = optionTexts();

        expect(hourOptions.length).toBe(24);
        expect(hourOptions[0]).toBe('00');
        expect(hourOptions[23]).toBe('23');
    });

    const disabledOptionTexts = (): string[] =>
        Array.from(rootElement.querySelectorAll<HTMLButtonElement>('.adf-date-time-picker-option'))
            .filter((option) => option.disabled)
            .map((option) => option.textContent.trim());

    it('should disable the hours outside the range on its first and last day', async () => {
        const range = { minDate: new Date(2024, 2, 15, 10, 30), maxDate: new Date(2024, 2, 15, 14, 0) };
        const { fixture } = await openPanel({ value: new Date(2024, 2, 15, 11, 0), twelveHour: false, ...range });

        await click(fixture, inPanel('adf-date-time-picker-hours'));
        const disabledHours = disabledOptionTexts();

        expect(disabledHours).toEqual([...Array(10).keys(), ...[15, 16, 17, 18, 19, 20, 21, 22, 23]].map((hour) => String(hour).padStart(2, '0')));
    });

    it('should disable the minutes outside the range within the first hour', async () => {
        const { fixture } = await openPanel({ value: new Date(2024, 2, 15, 10, 45), twelveHour: false, minDate: new Date(2024, 2, 15, 10, 30) });

        await click(fixture, inPanel('adf-date-time-picker-minutes'));
        const disabledMinutes = disabledOptionTexts();

        expect(disabledMinutes).toEqual(['00', '05', '10', '15', '20', '25']);
    });

    it('should not allow OK while the picked day and time are outside the range', async () => {
        const { fixture } = await openPanel({ value: new Date(2024, 2, 15, 9, 0), twelveHour: false, minDate: new Date(2024, 2, 15, 10, 30) });

        const okDisabled = (inPanel('adf-date-time-picker-ok') as HTMLButtonElement).disabled;
        await click(fixture, inPanel('adf-date-time-picker-hours'));
        await click(fixture, optionButtons()[11]);
        await click(fixture, optionButtons()[8]);
        const okDisabledAfterPicking = (inPanel('adf-date-time-picker-ok') as HTMLButtonElement).disabled;

        expect(okDisabled).toBeTrue();
        expect(okDisabledAfterPicking).toBeFalse();
    });

    const pressKey = async (fixture: ComponentFixture<SignalDateTimePickerPanelComponent>, element: HTMLElement, key: string): Promise<void> => {
        element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        fixture.detectChanges();
        await fixture.whenStable();
    };

    it('should keep only the selected hour in the tab order', async () => {
        const { fixture } = await openPanel({ value: new Date(2024, 2, 15, 10, 30), twelveHour: false });

        await click(fixture, inPanel('adf-date-time-picker-hours'));
        const tabStops = optionButtons().filter((option) => option.tabIndex === 0);

        expect(tabStops.map((option) => option.textContent.trim())).toEqual(['10']);
    });

    it('should move between the options with the arrow keys, by one and by a row', async () => {
        const { fixture } = await openPanel({ value: new Date(2024, 2, 15, 10, 30), twelveHour: false });
        await click(fixture, inPanel('adf-date-time-picker-hours'));
        const options = optionButtons();
        options[10].focus();

        await pressKey(fixture, options[10], 'ArrowRight');
        const afterRight = document.activeElement.textContent.trim();
        await pressKey(fixture, options[11], 'ArrowDown');
        const afterDown = document.activeElement.textContent.trim();
        await pressKey(fixture, options[15], 'ArrowLeft');
        const afterLeft = document.activeElement.textContent.trim();
        await pressKey(fixture, options[14], 'ArrowUp');
        const afterUp = document.activeElement.textContent.trim();

        expect([afterRight, afterDown, afterLeft, afterUp]).toEqual(['11', '15', '14', '10']);
    });

    it('should jump to the first and the last option with Home and End', async () => {
        const { fixture } = await openPanel({ value: new Date(2024, 2, 15, 10, 30), twelveHour: false });
        await click(fixture, inPanel('adf-date-time-picker-hours'));
        const options = optionButtons();
        options[10].focus();

        await pressKey(fixture, options[10], 'End');
        const atEnd = document.activeElement.textContent.trim();
        await pressKey(fixture, options[23], 'Home');
        const atStart = document.activeElement.textContent.trim();

        expect([atEnd, atStart]).toEqual(['23', '00']);
    });

    it('should skip the disabled options when moving with the arrow keys', async () => {
        const { fixture } = await openPanel({ value: new Date(2024, 2, 15, 12, 0), twelveHour: false, minDate: new Date(2024, 2, 15, 12, 0) });
        await click(fixture, inPanel('adf-date-time-picker-hours'));
        const options = optionButtons();
        options[12].focus();

        await pressKey(fixture, options[12], 'ArrowLeft');

        expect(document.activeElement.textContent.trim()).toBe('12');
    });

    it('should give the dialog a name', async () => {
        await openPanel({ value: new Date(2024, 2, 15, 10, 30) });

        expect(rootElement.querySelector('[role="dialog"]').getAttribute('aria-label')).toBe('FORM.SIGNAL_FORM.DATE_TIME_PICKER.TITLE');
    });

    it('should name the hours and minutes buttons after the value they show', async () => {
        await openPanel({ value: new Date(2024, 2, 15, 10, 30) });

        expect(inPanel('adf-date-time-picker-hours').getAttribute('aria-label')).toBe('FORM.SIGNAL_FORM.DATE_TIME_PICKER.HOURS_VALUE');
        expect(inPanel('adf-date-time-picker-minutes').getAttribute('aria-label')).toBe('FORM.SIGNAL_FORM.DATE_TIME_PICKER.MINUTES_VALUE');
    });
});
