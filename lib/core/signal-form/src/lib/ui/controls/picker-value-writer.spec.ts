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

import { model } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PickerValueWriter } from './picker-value-writer';

describe('PickerValueWriter', () => {
    const march15 = new Date(2024, 2, 15);

    const createWriter = (initial: Date | null = null) => {
        const fieldValue = TestBed.runInInjectionContext(() => model<Date | null>(initial));
        return { fieldValue, writer: new PickerValueWriter(fieldValue) };
    };

    it('should write a new value into the field', () => {
        const { fieldValue, writer } = createWriter();

        writer.write(march15);

        expect(fieldValue()).toBe(march15);
    });

    it('should not write a value the field already holds', () => {
        const { fieldValue, writer } = createWriter(march15);
        const writes: (Date | null)[] = [];
        fieldValue.subscribe((written) => writes.push(written));

        writer.write(new Date(2024, 2, 15));

        expect(writes).toEqual([]);
    });

    it('should write an empty value over a date', () => {
        const { fieldValue, writer } = createWriter(march15);

        writer.write(null);

        expect(fieldValue()).toBeNull();
    });

    it('should report the first value of the field as an outside change', () => {
        const { writer } = createWriter(march15);

        const changed = writer.takeOutsideChange();

        expect(changed).toBeTrue();
    });

    it('should not report an outside change twice for the same value', () => {
        const { writer } = createWriter(march15);
        writer.takeOutsideChange();

        const changed = writer.takeOutsideChange();

        expect(changed).toBeFalse();
    });

    it('should not report its own write as an outside change', () => {
        const { writer } = createWriter();
        writer.takeOutsideChange();

        writer.write(march15);
        const changed = writer.takeOutsideChange();

        expect(changed).toBeFalse();
    });

    it('should report a change made after its own write as an outside change', () => {
        const { fieldValue, writer } = createWriter();
        writer.write(march15);
        writer.takeOutsideChange();

        fieldValue.set(new Date(2025, 0, 1));
        const changed = writer.takeOutsideChange();

        expect(changed).toBeTrue();
    });
});
