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
    ...createWidgetStoriesMeta('A text input for whole numbers, with an optional minimum and maximum.'),
    title: 'Core/Signal Form/Integer'
};

export default meta;
type Story = StoryObj<SignalFormWidgetsStoryHostComponent>;

export const Empty: Story = {
    args: { fields: [{ id: 'count', name: 'Count', type: 'integer', placeholder: 'How many?' }] }
};

export const WithInitialValue: Story = {
    args: { fields: [{ id: 'count', name: 'Count', type: 'integer', value: '42' }] },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('textbox')).toHaveValue('42');
    }
};

export const Required: Story = {
    args: { fields: [{ id: 'count', name: 'Count', type: 'integer', required: true }] }
};

export const WithRange: Story = {
    args: { fields: [{ id: 'count', name: 'Count (from 10 to 20)', type: 'integer', value: '5', minValue: '10', maxValue: '20' }] },
    play: async ({ canvasElement }) => {
        await waitFor(() => expect(readStoryFormState(canvasElement)).toContain('"valid": false'), { timeout: STORY_TYPING_TIMEOUT_MS });
    }
};

export const ReadOnly: Story = {
    args: { fields: [{ id: 'count', name: 'Count', type: 'integer', value: '42' }], readOnly: true },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('textbox')).toBeDisabled();
    }
};

export const LeftLabel: Story = {
    args: { fields: [{ id: 'count', name: 'Count', type: 'integer' }], leftLabels: true }
};

export const TypingUpdatesTheForm: Story = {
    args: { fields: [{ id: 'count', name: 'Count', type: 'integer' }] },
    play: async ({ canvasElement }) => {
        await userEvent.type(within(canvasElement).getByRole('textbox'), '42');

        await waitFor(() => expect(readStoryFormState(canvasElement)).toContain('42'), { timeout: STORY_TYPING_TIMEOUT_MS });
    }
};
