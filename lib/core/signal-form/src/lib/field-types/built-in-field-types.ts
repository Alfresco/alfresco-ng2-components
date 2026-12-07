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

import {
    booleanInitialValue,
    dateInitialValue,
    dateTimeInitialValue,
    decimalInitialValue,
    dropdownInitialValue,
    completeDropdownOptions,
    radioInitialValue,
    completeRadioOptions
} from '../definition/field-value-readers';
import { FormFieldType } from '../definition/form-field-types';
import {
    booleanSubmittedValue,
    dateSubmittedValue,
    dateTimeSubmittedValue,
    decimalSubmittedValue,
    dropdownSubmittedValue,
    noSubmittedValue,
    numberSubmittedValue,
    peopleSubmittedValue,
    radioSubmittedValue,
    uploadSubmittedValue
} from '../submission/submission-values';
import {
    dateValidator,
    decimalValidator,
    dropdownValidator,
    maxLengthValidator,
    maxValueValidator,
    minLengthValidator,
    minValueValidator,
    numberValidator,
    patternValidator,
    requiredValidator
} from '../validation/field-validators';
import { groupDisplayValue, optionDisplayValue, peopleDisplayValue } from '../display/field-display-value';
import { fieldTypeAlias } from './field-type-resolution';
import type { FieldTypeDefinition, FieldTypeResolver } from './field-type-definition.interface';

export const PICKER_TYPING_DELAY_MS = 1000;
const TEXT_VALIDATORS = [requiredValidator, minLengthValidator, maxLengthValidator, patternValidator];

const textWidget = () => import('../ui/widgets/text/text-widget.component').then((widgets) => widgets.SignalTextWidgetComponent);
const integerWidget = () => import('../ui/widgets/integer/integer-widget.component').then((widgets) => widgets.SignalIntegerWidgetComponent);
const decimalWidget = () => import('../ui/widgets/decimal/decimal-widget.component').then((widgets) => widgets.SignalDecimalWidgetComponent);
const multilineTextWidget = () =>
    import('../ui/widgets/multiline-text/multiline-text-widget.component').then((widgets) => widgets.SignalMultilineTextWidgetComponent);
const amountWidget = () => import('../ui/widgets/amount/amount-widget.component').then((widgets) => widgets.SignalAmountWidgetComponent);
const checkboxWidget = () => import('../ui/widgets/checkbox/checkbox-widget.component').then((widgets) => widgets.SignalCheckboxWidgetComponent);
const dropdownWidget = () => import('../ui/widgets/dropdown/dropdown-widget.component').then((widgets) => widgets.SignalDropdownWidgetComponent);
const radioWidget = () => import('../ui/widgets/radio/radio-widget.component').then((widgets) => widgets.SignalRadioWidgetComponent);
const dateWidget = () => import('../ui/widgets/date/date-widget.component').then((widgets) => widgets.SignalDateWidgetComponent);
const dateTimeWidget = () => import('../ui/widgets/date-time/date-time-widget.component').then((widgets) => widgets.SignalDateTimeWidgetComponent);
const hyperlinkWidget = () => import('../ui/widgets/hyperlink/hyperlink-widget.component').then((widgets) => widgets.SignalHyperlinkWidgetComponent);
const displayTextWidget = () =>
    import('../ui/widgets/display-text/display-text-widget.component').then((widgets) => widgets.SignalDisplayTextWidgetComponent);

const TEXT_FIELD_TYPE: FieldTypeDefinition = { type: FormFieldType.Text, component: textWidget, validators: TEXT_VALIDATORS };

/**
 * The field types of today's form, with the same value handling and validation. Each type gets its component when its
 * widget is added.
 */
export const BUILT_IN_FIELD_TYPES: readonly FieldTypeDefinition[] = [
    TEXT_FIELD_TYPE,
    fieldTypeAlias(TEXT_FIELD_TYPE, FormFieldType.String),
    { type: FormFieldType.MultilineText, component: multilineTextWidget, validators: TEXT_VALIDATORS },
    {
        type: FormFieldType.Integer,
        component: integerWidget,
        submittedValue: numberSubmittedValue,
        validators: [requiredValidator, numberValidator, maxLengthValidator, minValueValidator, maxValueValidator]
    },
    {
        type: FormFieldType.Amount,
        component: amountWidget,
        submittedValue: numberSubmittedValue,
        validators: [requiredValidator, numberValidator, minValueValidator, maxValueValidator]
    },
    {
        type: FormFieldType.Decimal,
        component: decimalWidget,
        initialValue: decimalInitialValue,
        submittedValue: decimalSubmittedValue,
        validators: [requiredValidator, minValueValidator, maxValueValidator, decimalValidator]
    },
    {
        type: FormFieldType.Boolean,
        component: checkboxWidget,
        initialValue: booleanInitialValue,
        submittedValue: booleanSubmittedValue,
        validators: [requiredValidator]
    },
    {
        type: FormFieldType.Dropdown,
        component: dropdownWidget,
        options: completeDropdownOptions,
        initialValue: dropdownInitialValue,
        submittedValue: dropdownSubmittedValue,
        validators: [dropdownValidator],
        displayValue: optionDisplayValue
    },
    {
        type: FormFieldType.RadioButtons,
        component: radioWidget,
        options: completeRadioOptions,
        initialValue: radioInitialValue,
        submittedValue: radioSubmittedValue,
        validators: [requiredValidator],
        displayValue: optionDisplayValue
    },
    {
        type: FormFieldType.Date,
        component: dateWidget,
        initialValue: dateInitialValue,
        submittedValue: dateSubmittedValue,
        validators: [dateValidator],
        typingDelayMs: PICKER_TYPING_DELAY_MS
    },
    {
        type: FormFieldType.DateTime,
        component: dateTimeWidget,
        initialValue: dateTimeInitialValue,
        submittedValue: dateTimeSubmittedValue,
        validators: [dateValidator],
        typingDelayMs: PICKER_TYPING_DELAY_MS
    },
    { type: FormFieldType.Upload, submittedValue: uploadSubmittedValue, validators: [requiredValidator] },
    { type: FormFieldType.People, submittedValue: peopleSubmittedValue, validators: [requiredValidator], displayValue: peopleDisplayValue },
    {
        type: FormFieldType.FunctionalGroup,
        submittedValue: peopleSubmittedValue,
        validators: [requiredValidator],
        displayValue: groupDisplayValue
    },
    { type: FormFieldType.DisplayExternalProperty, validators: [requiredValidator] },
    { type: FormFieldType.FileViewer, validators: [requiredValidator] },
    { type: FormFieldType.PropertiesViewer, validators: [requiredValidator] },
    {
        type: FormFieldType.Hyperlink,
        component: hyperlinkWidget,
        submittedValue: noSubmittedValue
    },
    { type: FormFieldType.DisplayValue, component: textWidget, submittedValue: noSubmittedValue },
    {
        type: FormFieldType.ReadonlyText,
        component: displayTextWidget,
        submittedValue: noSubmittedValue
    },
    { type: FormFieldType.DisplayRichText },
    { type: FormFieldType.DataTable },
    { type: FormFieldType.Json },
    { type: FormFieldType.Button },
    { type: FormFieldType.BaseViewer }
];

/**
 * Resolves field types from a list of definitions; a later definition for the same type replaces an earlier one.
 *
 * @param definitions the definitions, in registration order
 * @returns a resolver over them
 */
export const createFieldTypeResolver = (definitions: readonly FieldTypeDefinition[]): FieldTypeResolver => {
    const byType = new Map(definitions.map((definition) => [definition.type, definition]));
    return { definitionFor: (type) => byType.get(type) };
};

export const BUILT_IN_FIELD_TYPE_RESOLVER: FieldTypeResolver = createFieldTypeResolver(BUILT_IN_FIELD_TYPES);
