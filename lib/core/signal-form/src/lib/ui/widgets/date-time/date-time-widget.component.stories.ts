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
    title: 'Core/Signal Form/Date time',
    component: SignalFormWidgetsStoryHostComponent,
    decorators: [applicationConfig({ providers: [...provideStoryCore()] })],
    parameters: {
        docs: {
            description: {
                component: `One input that shows, parses and accepts pasted text in the field's \`dateDisplayFormat\`, and a button that opens a
                    picker: the calendar first, then the hours and the minutes. The form state below the widget shows what the form
                    would submit.`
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
    args: { fields: [{ id: 'meeting', name: 'Meeting', type: 'datetime', placeholder: 'Pick a day and time' }] }
};

export const WithInitialValue: Story = {
    args: { fields: [{ id: 'meeting', name: 'Meeting', type: 'datetime', value: '2024-03-15 10:30 AM' }] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('textbox')).toHaveValue('15-3-2024 10:30 AM');
    }
};

export const TwentyFourHourFormat: Story = {
    args: {
        fields: [{ id: 'meeting', name: 'Meeting', type: 'datetime', value: '2024-03-15 02:45 PM', dateDisplayFormat: 'DD/MM/YYYY HH:mm' }]
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('textbox')).toHaveValue('15/03/2024 14:45');
    }
};

export const TwelveAndTwentyFourHourSideBySide: Story = {
    args: {
        fields: [
            { id: 'twelveHour', name: '12-hour (hh:mm A)', type: 'datetime', value: '2024-03-15 02:45 PM', dateDisplayFormat: 'DD/MM/YYYY hh:mm A' },
            { id: 'twentyFourHour', name: '24-hour (HH:mm)', type: 'datetime', value: '2024-03-15 02:45 PM', dateDisplayFormat: 'DD/MM/YYYY HH:mm' }
        ]
    },
    play: async ({ canvasElement }) => {
        const [twelveHourInput, twentyFourHourInput] = within(canvasElement).getAllByRole('textbox');

        await expect(twelveHourInput).toHaveValue('15/03/2024 02:45 PM');
        await expect(twentyFourHourInput).toHaveValue('15/03/2024 14:45');
    }
};

export const Required: Story = {
    args: { fields: [{ id: 'meeting', name: 'Meeting', type: 'datetime', required: true }] }
};

export const WithRange: Story = {
    args: {
        fields: [
            {
                id: 'meeting',
                name: 'Meeting (March 10 to 20, 2024)',
                type: 'datetime',
                value: '2024-03-15 10:30 AM',
                minValue: '2024-03-10',
                maxValue: '2024-03-20'
            }
        ]
    }
};

export const ReadOnly: Story = {
    args: { fields: [{ id: 'meeting', name: 'Meeting', type: 'datetime', value: '2024-03-15 10:30 AM' }], readOnly: true },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('textbox')).toBeDisabled();
    }
};

export const LeftLabel: Story = {
    args: { fields: [{ id: 'meeting', name: 'Meeting', type: 'datetime' }], leftLabels: true }
};

export const TypingSubmitsTheDatetime: Story = {
    args: { fields: [{ id: 'meeting', name: 'Meeting', type: 'datetime' }] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await userEvent.type(canvas.getByRole('textbox'), '15-3-2024 10:30 AM');

        await waitFor(() => expect(formState(canvasElement)).toContain(new Date(2024, 2, 15, 10, 30).toISOString()), {
            timeout: TYPING_AND_PAUSE_TIMEOUT_MS
        });
    }
};

export const TextThatIsNoDatetimeIsInvalid: Story = {
    args: { fields: [{ id: 'meeting', name: 'Meeting', type: 'datetime' }] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await userEvent.type(canvas.getByRole('textbox'), 'tomorrow');

        await waitFor(() => expect(formState(canvasElement)).toContain('"valid": false'), { timeout: TYPING_AND_PAUSE_TIMEOUT_MS });
    }
};

export const PickingInThePicker: Story = {
    args: { fields: [{ id: 'meeting', name: 'Meeting', type: 'datetime', value: '2024-03-15 10:30 AM' }] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const picker = within(document.body);

        await userEvent.click(canvasElement.querySelector('[data-automation-id="adf-date-time-widget-picker"]'));
        await userEvent.click(await picker.findByRole('button', { name: 'Mar 20, 2024' }));
        await userEvent.click(await picker.findByRole('button', { name: '3' }));
        await userEvent.click(await picker.findByRole('button', { name: '30' }));
        await userEvent.click(document.body.querySelector('[data-automation-id="adf-date-time-picker-ok"]'));

        await waitFor(() => expect(canvas.getByRole('textbox')).toHaveValue('20-3-2024 03:30 AM'));
    }
};

export const DatetimeBeforeTheMinimumIsInvalid: Story = {
    args: { fields: [{ id: 'meeting', name: 'Meeting (not before March 15, 2024 10:00 AM)', type: 'datetime', minValue: '2024-03-15 10:00 AM' }] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await userEvent.type(canvas.getByRole('textbox'), '15-3-2024 09:00 AM');

        await waitFor(() => expect(formState(canvasElement)).toContain('"valid": false'), { timeout: TYPING_AND_PAUSE_TIMEOUT_MS });
    }
};
