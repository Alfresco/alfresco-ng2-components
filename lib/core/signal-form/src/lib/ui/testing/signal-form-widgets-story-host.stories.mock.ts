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

import { JsonPipe, NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, Injector, input, Type, untracked } from '@angular/core';
import { applicationConfig, Meta } from '@storybook/angular';
import { provideStoryCore } from '../../../../../src/lib/stories/core-story.providers';
import type { FieldJson } from '../../definition/form-definition-json.interface';
import type { FormVariable } from '../../definition/form-definition.interface';
import { parseFormJson } from '../../definition/form-json-parser';
import { SignalForm } from '../../state/signal-form';
import { SignalAmountWidgetComponent } from '../widgets/amount/amount-widget.component';
import { SignalCheckboxWidgetComponent } from '../widgets/checkbox/checkbox-widget.component';
import { SignalDateTimeWidgetComponent } from '../widgets/date-time/date-time-widget.component';
import { SignalDateWidgetComponent } from '../widgets/date/date-widget.component';
import { SignalDecimalWidgetComponent } from '../widgets/decimal/decimal-widget.component';
import { SignalDisplayTextWidgetComponent } from '../widgets/display-text/display-text-widget.component';
import { SignalDropdownWidgetComponent } from '../widgets/dropdown/dropdown-widget.component';
import { SignalHyperlinkWidgetComponent } from '../widgets/hyperlink/hyperlink-widget.component';
import { SignalIntegerWidgetComponent } from '../widgets/integer/integer-widget.component';
import { SignalMultilineTextWidgetComponent } from '../widgets/multiline-text/multiline-text-widget.component';
import { SignalRadioWidgetComponent } from '../widgets/radio/radio-widget.component';
import { SignalTextWidgetComponent } from '../widgets/text/text-widget.component';

const WIDGETS_BY_FIELD_TYPE: Record<string, Type<unknown>> = {
    text: SignalTextWidgetComponent,
    string: SignalTextWidgetComponent,
    'multi-line-text': SignalMultilineTextWidgetComponent,
    integer: SignalIntegerWidgetComponent,
    bigdecimal: SignalDecimalWidgetComponent,
    amount: SignalAmountWidgetComponent,
    boolean: SignalCheckboxWidgetComponent,
    dropdown: SignalDropdownWidgetComponent,
    'radio-buttons': SignalRadioWidgetComponent,
    date: SignalDateWidgetComponent,
    datetime: SignalDateTimeWidgetComponent,
    hyperlink: SignalHyperlinkWidgetComponent,
    'readonly-text': SignalDisplayTextWidgetComponent
};

@Component({
    selector: 'adf-signal-form-widgets-story-host',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgComponentOutlet, JsonPipe],
    styles: [
        `
            :host {
                display: block;
                width: 480px;
                max-width: 100%;
            }
            pre {
                white-space: pre-wrap;
                overflow-wrap: anywhere;
            }
        `
    ],
    template: `
        @for (widget of widgets(); track widget.fieldId) {
            <ng-container *ngComponentOutlet="widget.component; inputs: { form: form(), field: widget.field, definition: widget.definition }" />
        }
        <h4>Form state</h4>
        <pre data-automation-id="story-form-state">{{ formState() | json }}</pre>
    `
})
export class SignalFormWidgetsStoryHostComponent {
    readonly fields = input.required<FieldJson[]>();
    readonly variables = input<FormVariable[]>([]);
    readonly readOnly = input(false);
    readonly leftLabels = input(false);

    private readonly injector = inject(Injector);

    protected readonly form = computed(() => {
        const definition = parseFormJson({
            formDefinition: {
                fields: [{ id: 'root', type: 'container', numberOfColumns: 1, fields: { 1: this.fields() } }],
                outcomes: [],
                variables: this.variables(),
                leftLabels: this.leftLabels()
            }
        });
        const options = { readOnly: this.readOnly() };
        return untracked(() => new SignalForm(definition, options, this.injector));
    });

    protected readonly widgets = computed(() =>
        this.fields().map(({ id, type }) => ({
            fieldId: id,
            component: WIDGETS_BY_FIELD_TYPE[type],
            field: this.form().fieldNode(id),
            definition: this.form().fieldDefinition(id)
        }))
    );

    protected readonly formState = computed(() => ({ valid: this.form().valid(), submittedValues: this.form().submittedValues() }));
}

export const STORY_TYPING_TIMEOUT_MS = 3000;

export const readStoryFormState = (canvasElement: HTMLElement): string =>
    canvasElement.querySelector('[data-automation-id="story-form-state"]').textContent;

export const createWidgetStoriesMeta = (description: string): Meta<SignalFormWidgetsStoryHostComponent> => ({
    component: SignalFormWidgetsStoryHostComponent,
    decorators: [applicationConfig({ providers: [...provideStoryCore()] })],
    parameters: { docs: { description: { component: `${description} The form state below the widget shows what the form would submit.` } } },
    argTypes: {
        fields: { control: 'object', description: 'The fields of the form, as the modeler saves them' },
        readOnly: { control: 'boolean', description: 'Makes the whole form read-only' },
        leftLabels: { control: 'boolean', description: 'Shows the labels to the left of the inputs' }
    },
    args: { readOnly: false, leftLabels: false }
});
