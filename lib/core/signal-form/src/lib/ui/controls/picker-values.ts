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

import { DateAdapter } from '@angular/material/core';
import { isValid } from 'date-fns';
import { DateFieldValue } from '../../definition/form-definition.interface';

/**
 * Reads what the user typed into a picker input. Empty text is no value; text the adapter can't parse becomes an
 * invalid date, so the field reports it rather than silently clearing.
 *
 * @param adapter the picker's date adapter
 * @param text the input's text
 * @param parseFormat the format to parse the text with
 * @returns the typed value
 */
export const typedPickerValue = (adapter: DateAdapter<Date>, text: string, parseFormat: string): Date | null => {
    if (!text.trim()) {
        return null;
    }
    const parsed = adapter.parse(text, parseFormat);
    return parsed && adapter.isValid(parsed) ? parsed : new Date(NaN);
};

/**
 * Returns the value a picker can show: a valid date, or `null` for anything else.
 *
 * @param value the field value
 * @returns the date to show
 */
export const pickerDate = (value: DateFieldValue): Date | null => (value instanceof Date && isValid(value) ? value : null);

/**
 * Tells whether two field values are the same moment, so a value written twice is not a change. Two invalid dates are
 * the same value.
 *
 * @param first the first value
 * @param second the second value
 * @returns `true` when both are the same value
 */
export const isSameDateValue = (first: DateFieldValue, second: DateFieldValue): boolean =>
    first === second || (first instanceof Date && second instanceof Date && Object.is(first.getTime(), second.getTime()));
