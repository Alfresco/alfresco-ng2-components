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

    it('should resolve more than one expression in the text', () => {
        const form = createFieldsForm([
            { id: 'full', type: 'readonly-text', value: '${field.first} ${field.last}' },
            { id: 'first', type: 'text', value: 'John' },
            { id: 'last', type: 'text', value: 'Doe' }
        ]);
        const fixture = renderWidget(SignalDisplayTextWidgetComponent, form, 'full');

        expect(shownText(fixture.nativeElement, 'full')).toBe('John Doe');
    });

    it('should resolve a variable of the form in the text', () => {
        const form = createFieldsForm([{ id: 'state', type: 'readonly-text', value: 'Status: ${variable.status}' }], {
            variables: [{ id: 'status', name: 'status', type: 'string', value: 'Active' }]
        });
        const fixture = renderWidget(SignalDisplayTextWidgetComponent, form, 'state');

        expect(shownText(fixture.nativeElement, 'state')).toBe('Status: Active');
    });

    it('should show the number a field holds in the text', () => {
        const form = createFieldsForm([
            { id: 'total', type: 'readonly-text', value: 'Count: ${field.count}' },
            { id: 'count', type: 'integer', value: '42' }
        ]);
        const fixture = renderWidget(SignalDisplayTextWidgetComponent, form, 'total');

        expect(shownText(fixture.nativeElement, 'total')).toBe('Count: 42');
    });

    it('should show nothing for a field the text refers to that does not exist', () => {
        const form = createFieldsForm([{ id: 'greeting', type: 'readonly-text', value: 'Hello ${field.nonExistent}' }]);
        const fixture = renderWidget(SignalDisplayTextWidgetComponent, form, 'greeting');

        expect(shownText(fixture.nativeElement, 'greeting')).toBe('Hello');
    });

    it('should keep the text with its expressions so that it resolves again as values change', () => {
        const form = createFieldsForm([
            { id: 'greeting', type: 'readonly-text', value: 'Hello ${field.name}' },
            { id: 'name', type: 'text', value: 'John' }
        ]);
        const fixture = renderWidget(SignalDisplayTextWidgetComponent, form, 'greeting');
        const first = shownText(fixture.nativeElement, 'greeting');

        form.setValue('name', 'Jane');
        fixture.detectChanges();
        form.setValue('name', 'Mary');
        fixture.detectChanges();

        expect(first).toBe('Hello John');
        expect(shownText(fixture.nativeElement, 'greeting')).toBe('Hello Mary');
    });

    it('should keep a long unbroken text within a container that sizes to its content', () => {
        const containerWidth = 200;
        const form = createFieldsForm([
            { id: 'headline', type: 'readonly-text', value: 'DisplaytextaspartoftheformDisplaytextaspartoftheformDisplaytextaspartoftheform' }
        ]);
        const fixture = renderWidget(SignalDisplayTextWidgetComponent, form, 'headline');
        const host: HTMLElement = fixture.nativeElement;
        host.style.display = 'grid';
        host.style.width = `${containerWidth}px`;
        document.body.appendChild(host);

        const width = host.querySelector('#headline').getBoundingClientRect().width;
        host.remove();

        expect(width).toBeLessThanOrEqual(containerWidth);
    });

    it('should add the custom classes of the field to its text, keeping its own', () => {
        const form = createFieldsForm([{ id: 'headline', type: 'readonly-text', value: 'Title', className: 'custom-one custom-two' }]);

        const fixture = renderWidget(SignalDisplayTextWidgetComponent, form, 'headline');
        const text: HTMLElement = fixture.nativeElement.querySelector('#headline');

        expect(text.classList).toContain('custom-one');
        expect(text.classList).toContain('custom-two');
        expect(text.classList).toContain('adf-display-text-widget');
    });
});
