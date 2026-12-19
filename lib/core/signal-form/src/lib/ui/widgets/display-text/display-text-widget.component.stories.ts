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

import { applicationConfig, componentWrapperDecorator, Meta, StoryObj } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { provideStoryCore } from '../../../../../../src/lib/stories/core-story.providers';
import { SignalFormWidgetsStoryHostComponent } from '../../testing/signal-form-widgets-story-host.stories.mock';

const meta: Meta<SignalFormWidgetsStoryHostComponent> = {
    title: 'Core/Signal Form/Display text',
    component: SignalFormWidgetsStoryHostComponent,
    decorators: [applicationConfig({ providers: [...provideStoryCore()] })],
    parameters: {
        docs: {
            description: {
                component: `Read-only text that can show the values of other fields of the form with \`\${field.<id>}\` expressions. The text follows
                    the values as they change.`
            }
        }
    },
    argTypes: {
        fields: { control: 'object', description: 'The fields of the form, as the modeler saves them' },
        readOnly: { control: 'boolean' },
        leftLabels: { control: 'boolean' }
    },
    args: { readOnly: false, leftLabels: false }
};

export default meta;
type Story = StoryObj<SignalFormWidgetsStoryHostComponent>;

export const PlainText: Story = {
    args: { fields: [{ id: 'notice', type: 'readonly-text', value: 'Please check the details before you continue.' }] }
};

export const FollowsAnotherField: Story = {
    args: {
        fields: [
            { id: 'name', name: 'Name', type: 'text' },
            { id: 'greeting', type: 'readonly-text', value: 'Hello ${field.name}' }
        ]
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await userEvent.type(canvas.getByRole('textbox'), 'Vito');

        await waitFor(() => expect(canvasElement.querySelector('#greeting').textContent.trim()).toBe('Hello Vito'));
    }
};

export const WithAVariable: Story = {
    args: {
        fields: [{ id: 'state', type: 'readonly-text', value: 'Status: ${variable.status}' }],
        variables: [{ id: 'status', name: 'status', type: 'string', value: 'Active' }]
    }
};

export const LongUnbrokenText: Story = {
    args: {
        fields: [{ id: 'headline', type: 'readonly-text', value: 'DisplaytextaspartoftheformDisplaytextaspartoftheformDisplaytextaspartoftheform' }]
    },
    decorators: [componentWrapperDecorator((story) => `<div style="width: 200px">${story}</div>`)]
};
