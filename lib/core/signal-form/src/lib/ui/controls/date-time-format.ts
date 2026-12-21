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

import { ADF_DATE_FORMATS } from '@alfresco/adf-core';

export const DEFAULT_TIME_FORMAT = 'HH:mm';

export interface DateTimeFormatParts {
    dateFormat: string;
    timeFormat: string;
}

const TIME_TOKENS = new Set(['H', 'h', 'k', 'm', 's', 'S', 'a', 'A']);
const CLOSING_QUOTES: Record<string, string> = { "'": "'", '[': ']' };
const SEPARATOR_AT_END = /[\sT,]+$/;
const QUOTED_TEXT = /'[^']*'|\[[^\]]*\]/g;
const DAY_PERIOD_TOKEN = /[aA]/;

const timeStartOf = (format: string): number => {
    let closingQuote: string | undefined;
    for (const [index, character] of [...format].entries()) {
        if (closingQuote) {
            closingQuote = character === closingQuote ? undefined : closingQuote;
        } else if (CLOSING_QUOTES[character]) {
            closingQuote = CLOSING_QUOTES[character];
        } else if (TIME_TOKENS.has(character)) {
            return index;
        }
    }
    return -1;
};

/**
 * Splits a date and time display format, such as `D-M-YYYY hh:mm A`, into the format of its date part and the format
 * of its time part. A format without a time part gets the default time format, and one without a date part gets the
 * default date format.
 *
 * @param format the display format of the field
 * @returns the date format and the time format
 */
export const splitDateTimeFormat = (format: string): DateTimeFormatParts => {
    const timeStart = timeStartOf(format);
    const hasTime = timeStart >= 0;
    const dateFormat = (hasTime ? format.slice(0, timeStart) : format).replace(SEPARATOR_AT_END, '');
    return {
        dateFormat: dateFormat || ADF_DATE_FORMATS.parse.dateInput,
        timeFormat: hasTime ? format.slice(timeStart) : DEFAULT_TIME_FORMAT
    };
};

/**
 * Tells whether a display format shows the hour on a twelve-hour clock, so it has an AM/PM token outside quoted text.
 *
 * @param format the display format of the field
 * @returns `true` when the format has an AM/PM token
 */
export const usesTwelveHourClock = (format: string): boolean => DAY_PERIOD_TOKEN.test(format.replace(QUOTED_TEXT, ''));
