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

import { Directive, effect, inject, input } from '@angular/core';
import { MatInput } from '@angular/material/input';
import { FieldErrorMessage } from '../widgets/field-error-message';

@Directive({ selector: 'input[matInput][adf-signal-field-error-state]' })
export class SignalFieldErrorStateDirective {
    readonly error = input<FieldErrorMessage | null>(null, { alias: 'adf-signal-field-error-state' });

    private readonly matInput = inject(MatInput);

    constructor() {
        this.matInput.errorStateMatcher = { isErrorState: () => this.error() !== null };
        effect(() => {
            this.error();
            this.matInput.updateErrorState();
        });
    }
}
