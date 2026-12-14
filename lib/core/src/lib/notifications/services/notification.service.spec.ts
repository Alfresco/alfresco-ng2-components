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

import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, inject as inject_1, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_SNACK_BAR_DEFAULT_OPTIONS, MatSnackBarConfig, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSnackBarHarness } from '@angular/material/snack-bar/testing';
import { NotificationService } from './notification.service';
import { TranslationService } from '../../translation/translation.service';
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { UnitTestingUtils } from '../../testing/unit-testing-utils';

@Component({
    template: '<div>Test div</div>',
    changeDetection: ChangeDetectionStrategy.Eager,
    providers: [NotificationService]
})
class ProvidesNotificationServiceComponent {
    notificationService = inject_1(NotificationService);

    sendMessageWithoutConfig() {
        return this.notificationService.openSnackMessage('Test notification');
    }

    sendMessage() {
        return this.notificationService.openSnackMessage('Test notification');
    }

    sendMessageWithArgs() {
        return this.notificationService.openSnackMessage('Test notification {{ arg }}', undefined, { arg: 'arg' });
    }

    sendCustomMessage() {
        const matSnackBarConfig = new MatSnackBarConfig();

        return this.notificationService.openSnackMessage('Test notification', matSnackBarConfig);
    }

    sendMessageActionWithoutConfig() {
        return this.notificationService.openSnackMessageAction('Test notification', 'TestWarn');
    }

    sendMessageAction() {
        return this.notificationService.openSnackMessageAction('Test notification', 'TestWarn');
    }

    sendCustomMessageAction() {
        const matSnackBarConfig = new MatSnackBarConfig();

        return this.notificationService.openSnackMessageAction('Test notification', 'TestWarn', matSnackBarConfig);
    }

    sendMessageWithDecorativeIcon() {
        const notificationConfig = new MatSnackBarConfig();
        notificationConfig.data = { decorativeIcon: 'info' };

        return this.notificationService.openSnackMessage('with decorative icon', notificationConfig);
    }

    sendMessageWithDecorativeIconAndAction() {
        const notificationConfig = new MatSnackBarConfig();
        notificationConfig.data = { decorativeIcon: 'folder' };

        return this.notificationService.openSnackMessageAction('with decorative icon', 'TestWarn', notificationConfig);
    }
}

describe('NotificationService', () => {
    let loader: HarnessLoader;
    let fixture: ComponentFixture<ProvidesNotificationServiceComponent>;
    let translationService: TranslationService;
    let liveAnnouncer: LiveAnnouncer;
    let testingUtils: UnitTestingUtils;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [MatSnackBarModule, ProvidesNotificationServiceComponent]
        });
        translationService = TestBed.inject(TranslationService);
        liveAnnouncer = TestBed.inject(LiveAnnouncer);
        fixture = TestBed.createComponent(ProvidesNotificationServiceComponent);
        fixture.detectChanges();
        loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
        testingUtils = new UnitTestingUtils(fixture.debugElement, loader);
    });

    it('should translate messages', () => {
        spyOn(translationService, 'instant').and.callThrough();

        fixture.componentInstance.sendMessage();
        fixture.detectChanges();

        expect(translationService.instant).toHaveBeenCalled();
    });

    it('should translate messages with args', () => {
        spyOn(translationService, 'instant').and.callThrough();

        fixture.componentInstance.sendMessageWithArgs();
        fixture.detectChanges();

        expect(translationService.instant).toHaveBeenCalledWith('Test notification {{ arg }}', { arg: 'arg' });
    });

    it('should translate the action', () => {
        spyOn(translationService, 'instant').and.callThrough();

        fixture.componentInstance.sendMessageAction();
        fixture.detectChanges();
        expect(translationService.instant).toHaveBeenCalledTimes(2);
    });

    describe('screen reader announcement', () => {
        beforeEach(() => {
            spyOn(liveAnnouncer, 'announce').and.resolveTo();
        });

        it('should not turn the snackbar content, with its close button, into a live region', async () => {
            fixture.componentInstance.sendMessageAction();
            fixture.detectChanges();

            const snackBar = await loader.getHarness(MatSnackBarHarness);

            expect(await snackBar.getAriaLive()).toBe('off');
        });

        it('should announce only the message, politely by default', () => {
            fixture.componentInstance.sendMessage();

            expect(liveAnnouncer.announce).toHaveBeenCalledOnceWith('Test notification', 'polite');
        });

        it('should announce the action label together with the message', () => {
            fixture.componentInstance.sendMessageAction();

            expect(liveAnnouncer.announce).toHaveBeenCalledOnceWith('Test notification. TestWarn', 'polite');
        });

        it('should announce with the politeness requested by the caller', () => {
            fixture.componentInstance.notificationService.openSnackMessage('Test notification', { politeness: 'assertive' });

            expect(liveAnnouncer.announce).toHaveBeenCalledOnceWith('Test notification', 'assertive');
        });

        it('should not announce when the caller asks for no announcement', () => {
            fixture.componentInstance.notificationService.openSnackMessage('Test notification', { politeness: 'off' });

            expect(liveAnnouncer.announce).not.toHaveBeenCalled();
        });

        it('should announce with the default politeness of the app when the caller does not give one', () => {
            TestBed.inject(MAT_SNACK_BAR_DEFAULT_OPTIONS).politeness = 'assertive';

            fixture.componentInstance.notificationService.openSnackMessage('Test notification');

            expect(liveAnnouncer.announce).toHaveBeenCalledOnceWith('Test notification', 'assertive');
        });

        it('should not announce when the default politeness of the app is off', () => {
            TestBed.inject(MAT_SNACK_BAR_DEFAULT_OPTIONS).politeness = 'off';

            fixture.componentInstance.notificationService.openSnackMessage('Test notification');

            expect(liveAnnouncer.announce).not.toHaveBeenCalled();
        });

        it('should announce the custom announcement message of the caller', () => {
            fixture.componentInstance.notificationService.openSnackMessage('Test notification', { announcementMessage: 'Custom announcement' });

            expect(liveAnnouncer.announce).toHaveBeenCalledOnceWith('Custom announcement', 'polite');
        });

        it('should not announce the action label when the action is not visible', () => {
            fixture.componentInstance.notificationService.showError('Test notification', 'TestWarn', null, false);

            expect(liveAnnouncer.announce).toHaveBeenCalledOnceWith('Test notification', 'polite');
        });
    });

    it('should open a message notification bar', async () => {
        fixture.componentInstance.sendMessage();
        fixture.detectChanges();

        const isLoaded = await testingUtils.snackbar.exists();
        expect(isLoaded).toBe(true);
    });

    it('should open a message notification bar without custom configuration', async () => {
        fixture.componentInstance.sendMessageWithoutConfig();
        fixture.detectChanges();
        const isLoaded = await testingUtils.snackbar.exists();
        expect(isLoaded).toBe(true);
    });

    it('should open a message notification bar with custom configuration', async () => {
        fixture.componentInstance.sendCustomMessage();
        fixture.detectChanges();

        expect(await testingUtils.snackbar.exists()).toBe(true);
    });

    it('should open a message notification bar with action', async () => {
        fixture.componentInstance.sendMessageAction();
        expect(await testingUtils.snackbar.exists()).toBe(true);
    });

    it('should open a message notification bar with action and custom configuration', async () => {
        fixture.componentInstance.sendCustomMessageAction();
        fixture.detectChanges();

        expect(await testingUtils.snackbar.exists()).toBe(true);
    });

    it('should open a message notification bar with action and no custom configuration', async () => {
        fixture.componentInstance.sendMessageActionWithoutConfig();
        fixture.detectChanges();

        expect(await testingUtils.snackbar.exists()).toBe(true);
    });

    it('should open a message notification bar with a decorative icon', async () => {
        fixture.componentInstance.sendMessageWithDecorativeIcon();
        expect(await testingUtils.icon.existsWithAncestorByDataAutomationId('adf-snackbar-message-content')).toBe(true);
    });

    it('should open a message notification bar with action and a decorative icon', async () => {
        fixture.componentInstance.sendMessageWithDecorativeIconAndAction();
        expect(await testingUtils.icon.existsWithAncestorByDataAutomationId('adf-snackbar-message-content')).toBe(true);
    });
});
