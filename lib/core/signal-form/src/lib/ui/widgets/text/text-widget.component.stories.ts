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

import { Meta, StoryObj } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import {
    createWidgetStoriesMeta,
    readStoryFormState,
    SignalFormWidgetsStoryHostComponent,
    STORY_TYPING_TIMEOUT_MS
} from '../../testing/signal-form-widgets-story-host.stories.mock';

const meta: Meta<SignalFormWidgetsStoryHostComponent> = {
    ...createWidgetStoriesMeta('A single-line text input. The label floats above the input, or sits to its left when the form uses left labels.'),
    title: 'Core/Signal Form/Text'
};

export default meta;
type Story = StoryObj<SignalFormWidgetsStoryHostComponent>;

export const Empty: Story = {
    args: { fields: [{ id: 'name', name: 'Name', type: 'text', placeholder: 'Your full name' }] }
};

export const WithInitialValue: Story = {
    args: { fields: [{ id: 'name', name: 'Name', type: 'text', value: 'Ada Lovelace' }] },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('textbox')).toHaveValue('Ada Lovelace');
    }
};

export const Required: Story = {
    args: { fields: [{ id: 'name', name: 'Name', type: 'text', required: true }] }
};

export const WithTooltip: Story = {
    args: { fields: [{ id: 'name', name: 'Name', type: 'text', tooltip: 'As it appears on your passport' }] },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('textbox')).toHaveAttribute('title', 'As it appears on your passport');
    }
};

export const WithMaxLength: Story = {
    args: { fields: [{ id: 'code', name: 'Code (at most 5 characters)', type: 'text', value: 'Ada', maxLength: 5 }] }
};

export const TextThatDoesNotMatchThePatternIsInvalid: Story = {
    args: { fields: [{ id: 'code', name: 'Digits only', type: 'text', value: 'Ada', regexPattern: '[0-9]+' }] },
    play: async ({ canvasElement }) => {
        await waitFor(() => expect(readStoryFormState(canvasElement)).toContain('"valid": false'), { timeout: STORY_TYPING_TIMEOUT_MS });
    }
};

export const ReadOnly: Story = {
    args: { fields: [{ id: 'name', name: 'Name', type: 'text', value: 'Ada Lovelace' }], readOnly: true },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('textbox')).toBeDisabled();
    }
};

export const LeftLabel: Story = {
    args: { fields: [{ id: 'name', name: 'Name', type: 'text' }], leftLabels: true }
};

export const TypingUpdatesTheForm: Story = {
    args: { fields: [{ id: 'name', name: 'Name', type: 'text' }] },
    play: async ({ canvasElement }) => {
        await userEvent.type(within(canvasElement).getByRole('textbox'), 'Ada');

        await waitFor(() => expect(readStoryFormState(canvasElement)).toContain('"name": "Ada"'), { timeout: STORY_TYPING_TIMEOUT_MS });
    }
};
