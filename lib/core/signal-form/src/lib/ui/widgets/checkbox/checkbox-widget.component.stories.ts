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
    ...createWidgetStoriesMeta('A checkbox that submits true or false.'),
    title: 'Core/Signal Form/Checkbox'
};

export default meta;
type Story = StoryObj<SignalFormWidgetsStoryHostComponent>;

export const Unchecked: Story = {
    args: { fields: [{ id: 'agree', name: 'I agree to the terms', type: 'boolean' }] },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('checkbox')).not.toBeChecked();
    }
};

export const Checked: Story = {
    args: { fields: [{ id: 'agree', name: 'I agree to the terms', type: 'boolean', value: true }] },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('checkbox')).toBeChecked();
    }
};

export const Required: Story = {
    args: { fields: [{ id: 'agree', name: 'I agree to the terms', type: 'boolean', required: true }] }
};

export const ReadOnly: Story = {
    args: { fields: [{ id: 'agree', name: 'I agree to the terms', type: 'boolean', value: true }], readOnly: true },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('checkbox')).toBeDisabled();
    }
};

export const ClickingSubmitsTheChoice: Story = {
    args: { fields: [{ id: 'agree', name: 'I agree to the terms', type: 'boolean' }] },
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('checkbox'));

        await waitFor(() => expect(readStoryFormState(canvasElement)).toContain('"agree": true'), { timeout: STORY_TYPING_TIMEOUT_MS });
    }
};
