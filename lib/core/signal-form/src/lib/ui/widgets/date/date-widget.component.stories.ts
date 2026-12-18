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

import { applicationConfig, Meta, StoryObj } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { provideStoryCore } from '../../../../../../src/lib/stories/core-story.providers';
import { SignalFormWidgetsStoryHostComponent } from '../../testing/signal-form-widgets-story-host.stories.mock';

const TYPING_AND_PAUSE_TIMEOUT_MS = 3000;

const formState = (canvasElement: HTMLElement): string => canvasElement.querySelector('[data-automation-id="story-form-state"]').textContent;

const meta: Meta<SignalFormWidgetsStoryHostComponent> = {
    title: 'Core/Signal Form/Date',
    component: SignalFormWidgetsStoryHostComponent,
    decorators: [applicationConfig({ providers: [...provideStoryCore()] })],
    parameters: {
        docs: {
            description: {
                component: `An input that shows, parses and accepts pasted text in the field's \`dateDisplayFormat\`, with Material's calendar. The
                    form state below the widget shows what the form would submit.`
            }
        }
    },
    argTypes: {
        fields: { control: 'object', description: 'The fields of the form, as the modeler saves them' },
        readOnly: { control: 'boolean', description: 'Makes the whole form read-only' },
        leftLabels: { control: 'boolean', description: 'Shows the labels to the left of the inputs' }
    },
    args: { readOnly: false, leftLabels: false }
};

export default meta;
type Story = StoryObj<SignalFormWidgetsStoryHostComponent>;

export const Empty: Story = {
    args: { fields: [{ id: 'due', name: 'Due', type: 'date', placeholder: 'Pick a day' }] }
};

export const WithInitialValue: Story = {
    args: { fields: [{ id: 'due', name: 'Due', type: 'date', value: '2024-03-15' }] },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('textbox')).toHaveValue('15-3-2024');
    }
};

export const CustomDisplayFormat: Story = {
    args: { fields: [{ id: 'due', name: 'Due', type: 'date', value: '2024-03-15', dateDisplayFormat: 'DD/MM/YYYY' }] },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('textbox')).toHaveValue('15/03/2024');
    }
};

export const Required: Story = {
    args: { fields: [{ id: 'due', name: 'Due', type: 'date', required: true }] }
};

export const WithMinimum: Story = {
    args: { fields: [{ id: 'due', name: 'Due (not before March 15, 2024)', type: 'date', minValue: '2024-03-15' }] }
};

export const ReadOnly: Story = {
    args: { fields: [{ id: 'due', name: 'Due', type: 'date', value: '2024-03-15' }], readOnly: true },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('textbox')).toBeDisabled();
    }
};

export const LeftLabel: Story = {
    args: { fields: [{ id: 'due', name: 'Due', type: 'date' }], leftLabels: true }
};

export const TypingSubmitsTheDate: Story = {
    args: { fields: [{ id: 'due', name: 'Due', type: 'date' }] },
    play: async ({ canvasElement }) => {
        await userEvent.type(within(canvasElement).getByRole('textbox'), '15-3-2024');

        await waitFor(() => expect(formState(canvasElement)).toContain('2024-03-15'), { timeout: TYPING_AND_PAUSE_TIMEOUT_MS });
    }
};

export const TextThatIsNoDateIsInvalid: Story = {
    args: { fields: [{ id: 'due', name: 'Due', type: 'date' }] },
    play: async ({ canvasElement }) => {
        await userEvent.type(within(canvasElement).getByRole('textbox'), 'tomorrow');

        await waitFor(() => expect(formState(canvasElement)).toContain('"valid": false'), { timeout: TYPING_AND_PAUSE_TIMEOUT_MS });
    }
};
