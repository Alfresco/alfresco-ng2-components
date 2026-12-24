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

import { ModelSignal } from '@angular/core';
import { DateFieldValue } from '../../definition/form-definition.interface';
import { isSameDateValue } from './picker-values';

export class PickerValueWriter {
    private lastWritten: DateFieldValue | undefined;

    constructor(private readonly fieldValue: ModelSignal<DateFieldValue>) {}

    /**
     * Writes a value into the field unless it is the value the field already holds.
     *
     * @param value the value to write
     */
    write(value: DateFieldValue): void {
        if (!isSameDateValue(value, this.fieldValue())) {
            this.lastWritten = value;
            this.fieldValue.set(value);
        }
    }

    /**
     * Tells whether the field value changed since this writer last wrote it, so a control can tell a change made
     * elsewhere from the echo of its own write. Asking again without a change answers `false`.
     *
     * @returns `true` when the field value was changed from outside the control
     */
    takeOutsideChange(): boolean {
        const current = this.fieldValue();
        const changed = current !== this.lastWritten;
        this.lastWritten = current;
        return changed;
    }
}
