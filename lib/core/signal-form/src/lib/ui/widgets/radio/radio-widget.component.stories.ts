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
    ...createWidgetStoriesMeta('A group of radio buttons for one choice among a few options.'),
    title: 'Core/Signal Form/Radio buttons'
};

export default meta;
type Story = StoryObj<SignalFormWidgetsStoryHostComponent>;

const SIZES = [
    { id: 'small', name: 'Small' },
    { id: 'medium', name: 'Medium' },
    { id: 'large', name: 'Large' }
];

export const WithOptions: Story = {
    args: { fields: [{ id: 'size', name: 'Size', type: 'radio-buttons', options: SIZES }] }
};

export const WithInitialSelection: Story = {
    args: { fields: [{ id: 'size', name: 'Size', type: 'radio-buttons', value: 'medium', options: SIZES }] },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('radio', { name: 'Medium' })).toBeChecked();
    }
};

export const Required: Story = {
    args: { fields: [{ id: 'size', name: 'Size', type: 'radio-buttons', required: true, options: SIZES }] }
};

export const WithTooltip: Story = {
    args: { fields: [{ id: 'size', name: 'Size', type: 'radio-buttons', tooltip: 'Pick the shirt size', options: SIZES }] }
};

export const ReadOnly: Story = {
    args: { fields: [{ id: 'size', name: 'Size', type: 'radio-buttons', value: 'medium', options: SIZES }], readOnly: true },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('radio', { name: 'Medium' })).toBeDisabled();
    }
};

export const ChoosingAnOptionSubmitsIt: Story = {
    args: { fields: [{ id: 'size', name: 'Size', type: 'radio-buttons', options: SIZES }] },
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('radio', { name: 'Large' }));

        await waitFor(() => expect(readStoryFormState(canvasElement)).toContain('large'), { timeout: STORY_TYPING_TIMEOUT_MS });
    }
};
