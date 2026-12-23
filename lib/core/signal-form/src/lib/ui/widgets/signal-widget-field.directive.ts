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

import { computed, Directive, inject, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { ErrorStateMatcher } from '@angular/material/core';
import type { FieldDefinition, FieldValue } from '../../definition/form-definition.interface';
import type { RowAddress, SignalForm } from '../../state/signal-form';
import { FieldErrorMessage, fieldErrorMessage } from './field-error-message';

const MISSING_VALUE_ERRORS: ReadonlySet<string> = new Set(['required', 'dropdown']);

@Directive()
export class SignalWidgetFieldDirective<TValue extends FieldValue = FieldValue> {
    readonly form = input.required<SignalForm>();
    readonly field = input.required<FieldTree<TValue>>();
    readonly definition = input.required<FieldDefinition>();
    readonly elementId = input<string>();
    readonly row = input<RowAddress>();

    readonly inputId = computed(() => this.elementId() ?? this.definition().id);
    readonly readOnly = computed(() => this.field()().readonly());
    readonly leftLabel = computed(() => this.form().definition.leftLabels);
    readonly fieldRequired = computed(() => this.field()().required());
    readonly showsFloatingLabel = computed(() => !this.leftLabel() && (!!this.definition().name || this.fieldRequired()));

    readonly showError = computed(() => {
        const state = this.field()();
        if (!state.invalid()) {
            return false;
        }
        return state.touched() || this.form().allErrorsShown() || state.errors().some(({ kind }) => !MISSING_VALUE_ERRORS.has(kind));
    });

    readonly error = computed((): FieldErrorMessage | null => {
        const [first] = this.field()().errors();
        if (!first) {
            return null;
        }
        return first.message ? { key: first.message } : fieldErrorMessage(first.kind, this.definition());
    });

    readonly shownError = computed(() => (this.showError() ? this.error() : null));

    readonly errorStateMatcher: ErrorStateMatcher = { isErrorState: () => this.shownError() !== null };
}

export const SIGNAL_WIDGET_FIELD_HOST_DIRECTIVE = {
    directive: SignalWidgetFieldDirective,
    inputs: ['form', 'field', 'definition', 'elementId', 'row']
};

/**
 * Injects the widget field directive of the host, typed for the value the widget edits.
 *
 * @returns the widget field directive of the host component
 */
export function injectSignalWidgetField<TValue extends FieldValue = FieldValue>(): SignalWidgetFieldDirective<TValue> {
    return inject(SignalWidgetFieldDirective) as SignalWidgetFieldDirective<TValue>;
}
