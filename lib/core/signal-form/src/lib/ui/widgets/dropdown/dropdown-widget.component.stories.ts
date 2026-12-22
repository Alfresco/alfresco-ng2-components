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
    ...createWidgetStoriesMeta('A select with a list of options, for one choice or several.'),
    title: 'Core/Signal Form/Dropdown'
};

export default meta;
type Story = StoryObj<SignalFormWidgetsStoryHostComponent>;

const COUNTRIES = [
    { id: 'italy', name: 'Italy' },
    { id: 'spain', name: 'Spain' },
    { id: 'france', name: 'France' }
];

export const WithOptions: Story = {
    args: { fields: [{ id: 'country', name: 'Country', type: 'dropdown', options: COUNTRIES }] }
};

export const Multiple: Story = {
    args: { fields: [{ id: 'countries', name: 'Countries', type: 'dropdown', selectionType: 'multiple', options: COUNTRIES }] }
};

export const Required: Story = {
    args: { fields: [{ id: 'country', name: 'Country', type: 'dropdown', required: true, options: COUNTRIES }] }
};

export const ReadOnly: Story = {
    args: { fields: [{ id: 'country', name: 'Country', type: 'dropdown', options: COUNTRIES }], readOnly: true },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('combobox')).toHaveAttribute('aria-disabled', 'true');
    }
};

export const LeftLabel: Story = {
    args: { fields: [{ id: 'country', name: 'Country', type: 'dropdown', options: COUNTRIES }], leftLabels: true }
};

export const ChoosingAnOptionSubmitsIt: Story = {
    args: { fields: [{ id: 'country', name: 'Country', type: 'dropdown', options: COUNTRIES }] },
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('combobox'));
        await userEvent.click(await within(canvasElement.ownerDocument.body).findByRole('option', { name: 'Spain' }));

        await waitFor(() => expect(readStoryFormState(canvasElement)).toContain('spain'), { timeout: STORY_TYPING_TIMEOUT_MS });
    }
};
