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

import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { createFieldsForm, renderWidget } from '../testing/widget-testing.mock';
import { SIGNAL_WIDGET_FIELD_HOST_DIRECTIVE, injectSignalWidgetField } from './signal-widget-field.directive';

@Component({ selector: 'adf-signal-probe-widget', template: '', hostDirectives: [SIGNAL_WIDGET_FIELD_HOST_DIRECTIVE] })
class SignalProbeWidgetComponent {
    readonly widget = injectSignalWidgetField<string>();
}

describe('SignalWidgetFieldDirective', () => {
    const probe = (fieldJson: object, settings = {}) => {
        const form = createFieldsForm([{ id: 'name', type: 'text', ...fieldJson }], settings);
        const fixture = renderWidget(SignalProbeWidgetComponent, form, 'name');
        return { form, fixture, widget: fixture.componentInstance.widget };
    };

    beforeEach(() => {
        TestBed.configureTestingModule({});
    });

    it('should use the field id as input id, unless the outlet gives one', () => {
        const { fixture, widget } = probe({});
        expect(widget.inputId()).toBe('name');

        fixture.componentRef.setInput('elementId', 'name-Row0');

        expect(widget.inputId()).toBe('name-Row0');
    });

    it('should follow the read-only and required state of the field', () => {
        const { form, widget } = probe({ readOnly: true });
        expect(widget.readOnly()).toBeTrue();
        expect(widget.fieldRequired()).toBeFalse();

        form.setRequired('name', true);

        expect(widget.fieldRequired()).toBeTrue();
    });

    it('should float the label for a named or required field, unless labels are on the left', () => {
        expect(probe({ name: 'Name' }).widget.showsFloatingLabel()).toBeTrue();
        expect(probe({ required: true }).widget.showsFloatingLabel()).toBeTrue();
        expect(probe({}).widget.showsFloatingLabel()).toBeFalse();
        expect(probe({ name: 'Name' }, { leftLabels: true }).widget.showsFloatingLabel()).toBeFalse();
    });

    it('should float the label once a rule makes an unnamed field required', () => {
        const { form, widget } = probe({});
        expect(widget.showsFloatingLabel()).toBeFalse();

        form.setRequired('name', true);

        expect(widget.showsFloatingLabel()).toBeTrue();
    });

    it('should show a missing value once the field is touched', () => {
        const { form, widget } = probe({ required: true });
        expect(widget.shownError()).toBeNull();
        expect(widget.errorStateMatcher.isErrorState(null, null)).toBeFalse();

        form.fieldNode('name')().markAsTouched();

        expect(widget.shownError()).toEqual({ key: 'FORM.FIELD.REQUIRED' });
        expect(widget.errorStateMatcher.isErrorState(null, null)).toBeTrue();
    });

    it('should show a missing value when the form shows every error', () => {
        const { form, widget } = probe({ required: true });

        form.showAllErrors();

        expect(widget.shownError()).toEqual({ key: 'FORM.FIELD.REQUIRED' });
    });

    it('should have no error for a valid field', () => {
        const { widget } = probe({ value: 'Ada' });

        expect(widget.error()).toBeNull();
        expect(widget.shownError()).toBeNull();
    });

    it("should show the form author's message for a pattern error", () => {
        const { widget } = probe({ value: 'Ada', regexPattern: '[0-9]+', customValidationMessage: 'APP.DIGITS_ONLY' });

        expect(widget.shownError()).toEqual({ key: 'APP.DIGITS_ONLY' });
    });
});
