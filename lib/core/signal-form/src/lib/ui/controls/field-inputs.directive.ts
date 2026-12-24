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

import { booleanAttribute, computed, Directive, input } from '@angular/core';
import { FieldErrorMessage } from '../widgets/field-error-message';

@Directive()
export class SignalFieldInputsDirective {
    readonly disabled = input(false, { transform: booleanAttribute });
    readonly readonly = input(false, { transform: booleanAttribute });
    readonly required = input(false, { transform: booleanAttribute });

    readonly inputId = input.required<string>();
    readonly label = input<string>();
    readonly labelAutomationId = input<string>();
    readonly placeholder = input('');
    readonly tooltip = input('');
    readonly error = input<FieldErrorMessage | null>(null);

    readonly locked = computed(() => this.disabled() || this.readonly());
}

export const SIGNAL_FIELD_INPUTS_HOST_DIRECTIVE = {
    directive: SignalFieldInputsDirective,
    inputs: ['disabled', 'readonly', 'required', 'inputId', 'label', 'labelAutomationId', 'placeholder', 'tooltip', 'error']
};
