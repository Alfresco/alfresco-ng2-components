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
    ...createWidgetStoriesMeta('A money input with a currency prefix and optional fraction digits.'),
    title: 'Core/Signal Form/Amount'
};

export default meta;
type Story = StoryObj<SignalFormWidgetsStoryHostComponent>;

export const Empty: Story = {
    args: { fields: [{ id: 'price', name: 'Price', type: 'amount', placeholder: '1000' }] }
};

export const WithInitialValue: Story = {
    args: { fields: [{ id: 'price', name: 'Price', type: 'amount', value: '1250.5' }] },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('textbox')).toHaveValue('1250.5');
    }
};

export const WithCurrencyAndFractions: Story = {
    args: { fields: [{ id: 'price', name: 'Price', type: 'amount', currency: '€', enableFractions: true, value: '1250.5' }] }
};

export const Required: Story = {
    args: { fields: [{ id: 'price', name: 'Price', type: 'amount', required: true }] }
};

export const ReadOnly: Story = {
    args: { fields: [{ id: 'price', name: 'Price', type: 'amount', value: '1250.5' }], readOnly: true },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('textbox')).toBeDisabled();
    }
};

export const LeftLabel: Story = {
    args: { fields: [{ id: 'price', name: 'Price', type: 'amount' }], leftLabels: true }
};

export const TypingUpdatesTheForm: Story = {
    args: { fields: [{ id: 'price', name: 'Price', type: 'amount' }] },
    play: async ({ canvasElement }) => {
        await userEvent.type(within(canvasElement).getByRole('textbox'), '99');

        await waitFor(() => expect(readStoryFormState(canvasElement)).toContain('99'), { timeout: STORY_TYPING_TIMEOUT_MS });
    }
};
