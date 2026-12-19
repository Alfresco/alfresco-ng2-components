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

import { DEFAULT_TIME_FORMAT, splitDateTimeFormat, usesTwelveHourClock } from './date-time-format';

describe('splitDateTimeFormat', () => {
    it('should split the default datetime format into its date and its time', () => {
        const parts = splitDateTimeFormat('D-M-YYYY hh:mm A');

        expect(parts.dateFormat).toBe('D-M-YYYY');
        expect(parts.timeFormat).toBe('hh:mm A');
    });

    it('should split a 24-hour format', () => {
        const parts = splitDateTimeFormat('DD/MM/YYYY HH:mm:ss');

        expect(parts.dateFormat).toBe('DD/MM/YYYY');
        expect(parts.timeFormat).toBe('HH:mm:ss');
    });

    it('should leave the letter T that joins the day and the time out of both parts', () => {
        const parts = splitDateTimeFormat('YYYY-MM-DDTHH:mm');

        expect(parts.dateFormat).toBe('YYYY-MM-DD');
        expect(parts.timeFormat).toBe('HH:mm');
    });

    it('should keep a month name in the date part', () => {
        const parts = splitDateTimeFormat('MMMM D, YYYY, h:mm a');

        expect(parts.dateFormat).toBe('MMMM D, YYYY');
        expect(parts.timeFormat).toBe('h:mm a');
    });

    it('should not take quoted text for a time part', () => {
        const parts = splitDateTimeFormat("D-M-YYYY 'at' HH:mm");

        expect(parts.dateFormat).toBe("D-M-YYYY 'at'");
        expect(parts.timeFormat).toBe('HH:mm');
    });

    it('should not take bracketed text for a time part', () => {
        const parts = splitDateTimeFormat('D-M-YYYY [hours] HH:mm');

        expect(parts.dateFormat).toBe('D-M-YYYY [hours]');
        expect(parts.timeFormat).toBe('HH:mm');
    });

    it('should give a format without a time part the default time format', () => {
        const parts = splitDateTimeFormat('DD/MM/YYYY');

        expect(parts.dateFormat).toBe('DD/MM/YYYY');
        expect(parts.timeFormat).toBe(DEFAULT_TIME_FORMAT);
    });

    it('should give a format without a date part the default date format', () => {
        const parts = splitDateTimeFormat('HH:mm');

        expect(parts.dateFormat).toBe('dd-MM-yyyy');
        expect(parts.timeFormat).toBe('HH:mm');
    });

    it('should give an empty format both defaults', () => {
        const parts = splitDateTimeFormat('');

        expect(parts.dateFormat).toBe('dd-MM-yyyy');
        expect(parts.timeFormat).toBe(DEFAULT_TIME_FORMAT);
    });
});

describe('usesTwelveHourClock', () => {
    it('should be true for a format with an AM/PM token', () => {
        expect(usesTwelveHourClock('D-M-YYYY hh:mm A')).toBe(true);
        expect(usesTwelveHourClock('dd/MM/yyyy h:mm a')).toBe(true);
    });

    it('should be false for a twenty-four-hour format', () => {
        expect(usesTwelveHourClock('DD/MM/YYYY HH:mm')).toBe(false);
    });

    it('should ignore an a or A inside quoted or bracketed text', () => {
        expect(usesTwelveHourClock("dd-MM-yyyy 'at' HH:mm")).toBe(false);
        expect(usesTwelveHourClock('DD-MM-YYYY [at] HH:mm')).toBe(false);
    });
});
