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
import { expect, within } from 'storybook/test';
import { provideStoryCore } from '../../../../../../src/lib/stories/core-story.providers';
import { SignalFormWidgetsStoryHostComponent } from '../../testing/signal-form-widgets-story-host.stories.mock';

const meta: Meta<SignalFormWidgetsStoryHostComponent> = {
    title: 'Core/Signal Form/Hyperlink',
    component: SignalFormWidgetsStoryHostComponent,
    decorators: [applicationConfig({ providers: [...provideStoryCore()] })],
    parameters: {
        docs: {
            description: {
                component: `A link with the field's name above it. The link opens in a new tab, and a screen reader announces the field name
                    before the link text.`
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

export const Default: Story = {
    args: { fields: [{ id: 'site', name: 'Company site', type: 'hyperlink', hyperlinkUrl: 'https://www.hyland.com' }] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const link = canvas.getByRole('link');

        await expect(link).toHaveAttribute('href', 'https://www.hyland.com');
        await expect(link).toHaveAttribute('target', '_blank');
    }
};

export const WithDisplayTextAndTooltip: Story = {
    args: {
        fields: [
            {
                id: 'site',
                name: 'Company site',
                type: 'hyperlink',
                hyperlinkUrl: 'www.hyland.com',
                displayText: 'Visit our site',
                tooltip: 'Opens in a new tab'
            }
        ]
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('link', { name: /Company site Visit our site/ })).toHaveAttribute('href', 'http://www.hyland.com');
    }
};

export const WithoutName: Story = {
    args: { fields: [{ id: 'site', type: 'hyperlink', hyperlinkUrl: 'https://www.hyland.com' }] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('link')).not.toHaveAttribute('aria-labelledby');
    }
};

export const WithoutAddress: Story = {
    args: { fields: [{ id: 'site', name: 'Company site', type: 'hyperlink' }] }
};

export const ValueOverTheConfiguredAddress: Story = {
    args: { fields: [{ id: 'site', name: 'Site', type: 'hyperlink', value: 'www.alfresco.com', hyperlinkUrl: 'www.alfresco-test.com' }] }
};
