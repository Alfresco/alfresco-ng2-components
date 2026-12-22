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
    ...createWidgetStoriesMeta('A text input for decimal numbers, kept as text so no precision is lost.'),
    title: 'Core/Signal Form/Decimal'
};

export default meta;
type Story = StoryObj<SignalFormWidgetsStoryHostComponent>;

export const Empty: Story = {
    args: { fields: [{ id: 'ratio', name: 'Ratio', type: 'bigdecimal', placeholder: 'For example 0.75' }] }
};

export const WithInitialValue: Story = {
    args: { fields: [{ id: 'ratio', name: 'Ratio', type: 'bigdecimal', value: '3.14159' }] },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('textbox')).toHaveValue('3.14159');
    }
};

export const Required: Story = {
    args: { fields: [{ id: 'ratio', name: 'Ratio', type: 'bigdecimal', required: true }] }
};

export const ReadOnly: Story = {
    args: { fields: [{ id: 'ratio', name: 'Ratio', type: 'bigdecimal', value: '3.14159' }], readOnly: true },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('textbox')).toBeDisabled();
    }
};

export const LeftLabel: Story = {
    args: { fields: [{ id: 'ratio', name: 'Ratio', type: 'bigdecimal' }], leftLabels: true }
};

export const TypingUpdatesTheForm: Story = {
    args: { fields: [{ id: 'ratio', name: 'Ratio', type: 'bigdecimal' }] },
    play: async ({ canvasElement }) => {
        await userEvent.type(within(canvasElement).getByRole('textbox'), '2.5');

        await waitFor(() => expect(readStoryFormState(canvasElement)).toContain('2.5'), { timeout: STORY_TYPING_TIMEOUT_MS });
    }
};
