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

import { TestBed } from '@angular/core/testing';
import { NoopTranslateModule } from '../../../../../../src/lib/testing/noop-translate.module';
import { createFieldsForm, renderWidget } from '../../testing/widget-testing.mock';
import { SignalHyperlinkWidgetComponent } from './hyperlink-widget.component';

describe('SignalHyperlinkWidgetComponent', () => {
    const link = (element: HTMLElement, fieldId: string): HTMLAnchorElement => element.querySelector(`#${fieldId}`);

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [NoopTranslateModule] });
    });

    it('should link to the configured address, adding the scheme it misses, and show the display text', () => {
        const form = createFieldsForm([{ id: 'site', name: 'Site', type: 'hyperlink', hyperlinkUrl: 'hyland.com', displayText: 'Hyland' }]);
        const fixture = renderWidget(SignalHyperlinkWidgetComponent, form, 'site');
        const anchor = link(fixture.nativeElement, 'site');
        const address = anchor.getAttribute('href');
        const shownText = anchor.textContent.trim();

        expect(address).toBe('http://hyland.com');
        expect(shownText).toBe('Hyland');
    });

    it('should open the link in a new tab without handing over the opener', () => {
        const form = createFieldsForm([{ id: 'site', type: 'hyperlink', hyperlinkUrl: 'hyland.com' }]);
        const fixture = renderWidget(SignalHyperlinkWidgetComponent, form, 'site');
        const anchor = link(fixture.nativeElement, 'site');

        expect(anchor.target).toBe('_blank');
        expect(anchor.rel).toBe('nofollow noopener');
    });

    it('should link to the value of the field, as it is when it already has a scheme, and show it as the text', () => {
        const form = createFieldsForm([{ id: 'secure', type: 'hyperlink', value: 'https://example.org' }]);
        const fixture = renderWidget(SignalHyperlinkWidgetComponent, form, 'secure');
        const anchor = link(fixture.nativeElement, 'secure');
        const address = anchor.getAttribute('href');
        const shownText = anchor.textContent.trim();

        expect(address).toBe('https://example.org');
        expect(shownText).toBe('https://example.org');
    });

    it('should link nowhere when there is no address', () => {
        const form = createFieldsForm([{ id: 'nowhere', type: 'hyperlink' }]);
        const fixture = renderWidget(SignalHyperlinkWidgetComponent, form, 'nowhere');
        const anchor = link(fixture.nativeElement, 'nowhere');
        const address = anchor.getAttribute('href');

        expect(address).toBe('#');
    });

    it('should show the name of the field and the configured tooltip', () => {
        const form = createFieldsForm([{ id: 'site', name: 'Site', type: 'hyperlink', hyperlinkUrl: 'hyland.com', tooltip: 'Open the site' }]);
        const fixture = renderWidget(SignalHyperlinkWidgetComponent, form, 'site');
        const name = fixture.nativeElement.querySelector('.adf-label').textContent.trim();
        const tooltip = fixture.nativeElement.querySelector('[title]').title;

        expect(name).toBe('Site');
        expect(tooltip).toBe('Open the site');
    });

    it('should name the link after the field name and its own text', () => {
        const form = createFieldsForm([{ id: 'site', name: 'Site', type: 'hyperlink', hyperlinkUrl: 'hyland.com' }]);
        const fixture = renderWidget(SignalHyperlinkWidgetComponent, form, 'site');
        const anchor = link(fixture.nativeElement, 'site');
        const labelId = fixture.nativeElement.querySelector('.adf-label').id;

        expect(anchor.getAttribute('aria-labelledby')).toBe(`${labelId} site`);
    });

    it('should not point the link at a label when the field has no name', () => {
        const form = createFieldsForm([{ id: 'unnamed', type: 'hyperlink', hyperlinkUrl: 'hyland.com' }]);
        const fixture = renderWidget(SignalHyperlinkWidgetComponent, form, 'unnamed');
        const anchor = link(fixture.nativeElement, 'unnamed');

        expect(anchor.hasAttribute('aria-labelledby')).toBe(false);
    });

    it('should link to the value of the field over the configured address', () => {
        const form = createFieldsForm([{ id: 'site', type: 'hyperlink', value: 'www.alfresco.com', hyperlinkUrl: 'www.alfresco-test.com' }]);
        const fixture = renderWidget(SignalHyperlinkWidgetComponent, form, 'site');

        expect(link(fixture.nativeElement, 'site').getAttribute('href')).toBe('http://www.alfresco.com');
    });

    it('should show the address as the text when there is no display text', () => {
        const form = createFieldsForm([{ id: 'site', type: 'hyperlink', hyperlinkUrl: 'https://www.alfresco.com/' }]);
        const fixture = renderWidget(SignalHyperlinkWidgetComponent, form, 'site');

        expect(link(fixture.nativeElement, 'site').textContent.trim()).toBe('https://www.alfresco.com/');
    });

    it('should show no text when there is neither a display text nor an address', () => {
        const form = createFieldsForm([{ id: 'site', type: 'hyperlink' }]);
        const fixture = renderWidget(SignalHyperlinkWidgetComponent, form, 'site');

        expect(link(fixture.nativeElement, 'site').textContent.trim()).toBe('');
    });

    it('should follow an address that a rule sets after the widget is shown', () => {
        const form = createFieldsForm([{ id: 'site', type: 'hyperlink', hyperlinkUrl: 'hyland.com' }]);
        const fixture = renderWidget(SignalHyperlinkWidgetComponent, form, 'site');

        form.setValue('site', 'https://example.org');
        fixture.detectChanges();

        expect(link(fixture.nativeElement, 'site').getAttribute('href')).toBe('https://example.org');
    });

    it('should add the custom classes of the field to its container, keeping its own', () => {
        const form = createFieldsForm([{ id: 'site', type: 'hyperlink', hyperlinkUrl: 'hyland.com', className: 'custom-one custom-two' }]);

        const fixture = renderWidget(SignalHyperlinkWidgetComponent, form, 'site');
        const container: HTMLElement = fixture.nativeElement.querySelector('.adf-hyperlink-widget');

        expect(container.classList).toContain('custom-one');
        expect(container.classList).toContain('custom-two');
    });
});
