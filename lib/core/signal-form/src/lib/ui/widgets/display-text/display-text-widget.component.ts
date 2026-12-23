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

import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { valueAsText } from '../../../display/field-display-value';
import { TYPED_VALUE_FORMATTING } from '../../../state/field-metadata';
import { SIGNAL_WIDGET_FIELD_HOST_DIRECTIVE, injectSignalWidgetField } from '../signal-widget-field.directive';

@Component({
    selector: 'adf-signal-display-text-widget',
    templateUrl: './display-text-widget.component.html',
    styleUrl: './display-text-widget.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [SIGNAL_WIDGET_FIELD_HOST_DIRECTIVE],
    imports: [TranslatePipe]
})
export class SignalDisplayTextWidgetComponent {
    protected readonly widget = injectSignalWidgetField();
    protected readonly text = computed(() => {
        const state = this.widget.field()();
        const value = state.value();
        const formatValues = state.metadata(TYPED_VALUE_FORMATTING)?.() ?? false;
        if (typeof value === 'string') {
            return this.widget.form().resolveText(value, { formatValues });
        }
        return formatValues ? this.widget.form().displayValue(this.widget.definition(), value) : valueAsText(value);
    });
}
