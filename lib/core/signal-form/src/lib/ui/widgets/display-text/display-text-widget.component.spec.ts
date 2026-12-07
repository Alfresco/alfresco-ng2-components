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

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NoopTranslateModule } from '../../../../../../src/lib/testing/noop-translate.module';
import { createFieldsForm, renderWidget } from '../../testing/widget-testing.mock';
import { SignalDisplayTextWidgetComponent } from './display-text-widget.component';

describe('SignalDisplayTextWidgetComponent', () => {
    const shippingFields = [
        { id: 'greeting', type: 'readonly-text', value: 'Hello ${field.name}, shipping to ${field.country}' },
        { id: 'name', type: 'text' },
        { id: 'country', type: 'dropdown', options: [{ id: 'it', name: 'Italy' }], value: 'it' }
    ];
    const shownText = (element: HTMLElement, fieldId: string): string | undefined => element.querySelector(`#${fieldId}`)?.textContent?.trim();

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [NoopTranslateModule] });
    });

    it('should resolve the expressions of a read-only text as the values they use change', () => {
        const form = createFieldsForm(shippingFields);
        const fixture = renderWidget(SignalDisplayTextWidgetComponent, form, 'greeting');
        const textBefore = shownText(fixture.nativeElement, 'greeting');

        form.setValue('name', 'Vito');
        fixture.detectChanges();
        const textAfter = shownText(fixture.nativeElement, 'greeting');

        expect(textBefore).toBe('Hello , shipping to it');
        expect(textAfter).toBe('Hello Vito, shipping to it');
    });

    it('should show the values an expression uses by name while typed value formatting is on, following the feature', () => {
        const typedValueFormatting = signal(true);
        const form = createFieldsForm(shippingFields, {}, { features: { typedValueFormatting } });
        const fixture = renderWidget(SignalDisplayTextWidgetComponent, form, 'greeting');
        const textWhileOn = shownText(fixture.nativeElement, 'greeting');

        typedValueFormatting.set(false);
        fixture.detectChanges();
        const textWhileOff = shownText(fixture.nativeElement, 'greeting');

        expect(textWhileOn).toBe('Hello , shipping to Italy');
        expect(textWhileOff).toBe('Hello , shipping to it');
    });

    it('should show a person by name while typed value formatting is on', () => {
        const form = createFieldsForm(
            [{ id: 'owner', type: 'people', value: [{ firstName: 'Ada', lastName: 'Lovelace' }] }],
            {},
            { features: { typedValueFormatting: true } }
        );
        const fixture = renderWidget(SignalDisplayTextWidgetComponent, form, 'owner');
        const owner = shownText(fixture.nativeElement, 'owner');

        expect(owner).toBe('Ada Lovelace');
    });

    it('should show a person as JSON while typed value formatting is off', () => {
        const form = createFieldsForm(
            [{ id: 'owner', type: 'people', value: [{ firstName: 'Ada', lastName: 'Lovelace' }] }],
            {},
            { features: { typedValueFormatting: false } }
        );
        const fixture = renderWidget(SignalDisplayTextWidgetComponent, form, 'owner');
        const owner = shownText(fixture.nativeElement, 'owner');

        expect(owner).toBe('[{"firstName":"Ada","lastName":"Lovelace"}]');
    });

    it('should show the configured tooltip', () => {
        const form = createFieldsForm([{ id: 'headline', type: 'readonly-text', value: 'Title', tooltip: 'The page title' }]);
        const fixture = renderWidget(SignalDisplayTextWidgetComponent, form, 'headline');
        const tooltip = fixture.nativeElement.querySelector('#headline').title;

        expect(tooltip).toBe('The page title');
    });
});
