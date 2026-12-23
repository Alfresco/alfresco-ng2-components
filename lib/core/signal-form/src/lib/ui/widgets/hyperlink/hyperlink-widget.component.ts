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
import { SIGNAL_WIDGET_FIELD_HOST_DIRECTIVE, injectSignalWidgetField } from '../signal-widget-field.directive';

const DEFAULT_URL = '#';
const DEFAULT_SCHEME = 'http://';
const WEB_SCHEME = /^https?:\/\//i;

@Component({
    selector: 'adf-signal-hyperlink-widget',
    templateUrl: './hyperlink-widget.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [SIGNAL_WIDGET_FIELD_HOST_DIRECTIVE],
    imports: [TranslatePipe]
})
export class SignalHyperlinkWidgetComponent {
    protected readonly widget = injectSignalWidgetField<string | null>();
    protected readonly labelId = computed(() => `${this.widget.inputId()}-label`);

    protected readonly linkNameIds = computed(() => (this.widget.definition().name ? `${this.labelId()} ${this.widget.inputId()}` : null));

    protected readonly url = computed(() => {
        const target = this.widget.field()().value() || this.widget.definition().hyperlinkUrl;
        if (!target) {
            return DEFAULT_URL;
        }
        return WEB_SCHEME.test(target) ? target : `${DEFAULT_SCHEME}${target}`;
    });

    protected readonly text = computed(
        () => this.widget.definition().displayText || this.widget.definition().hyperlinkUrl || this.widget.field()().value()
    );
}
