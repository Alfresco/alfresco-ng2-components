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

import { Component, DebugElement, EventEmitter, Output, SimpleChange, SimpleChanges, TemplateRef, Input, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, discardPeriodicTasks, fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { AppConfigService } from '../../app-config';
import { EventMock } from '../../mock';
import { UnitTestingUtils } from '../../testing';
import { DownloadPromptActions } from '../models/download-prompt.actions';
import { CloseButtonPosition } from '../models/viewer.model';
import { ViewUtilService } from '../services/view-util.service';
import { DownloadPromptDialogComponent } from './download-prompt-dialog/download-prompt-dialog.component';
import { ViewerWithCustomMoreActionsComponent } from './mock/adf-viewer-container-more-actions.component.mock';
import { ViewerWithCustomOpenWithComponent } from './mock/adf-viewer-container-open-with.component.mock';
import { ViewerWithCustomSidebarComponent } from './mock/adf-viewer-container-sidebar.component.mock';
import { ViewerWithCustomToolbarActionsComponent } from './mock/adf-viewer-container-toolbar-actions.component.mock';
import { ViewerWithCustomToolbarComponent } from './mock/adf-viewer-container-toolbar.component.mock';
import { ViewerComponent } from './viewer.component';
import { ThumbnailService } from '../../common/services/thumbnail.service';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { ViewerRenderComponent } from './viewer-render/viewer-render.component';
import { PDF_VIEWER_COMPONENT } from '../tokens/pdf-viewer.token';
import { PdfViewerRef } from '../tokens/pdf-viewer-ref';
import { By } from '@angular/platform-browser';

@Component({
    selector: 'adf-dialog-dummy',
    template: ``,
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: true
})
class DummyDialogComponent {}

@Component({
    selector: 'adf-viewer-breadcrumb-mock',
    imports: [ViewerComponent],
    changeDetection: ChangeDetectionStrategy.Eager,
    template: `
        <adf-viewer>
            <div class="adf-viewer-toolbar-breadcrumb"></div>
        </adf-viewer>
    `
})
class ViewerWithBreadcrumbHostComponent {}

describe('ViewerComponent', () => {
    let component: ViewerComponent<unknown>;
    let fixture: ComponentFixture<ViewerComponent<unknown>>;
    let dialog: MatDialog;
    let viewUtilService: ViewUtilService;
    let appConfigService: AppConfigService;
    let thumbnailService: ThumbnailService;
    let testingUtils: UnitTestingUtils;

    const getFileName = (): string => testingUtils.getByCSS('#adf-viewer-display-name').nativeElement.textContent;
    const getTitle = (): string => testingUtils.getByCSS('.adf-viewer__title-value')?.nativeElement?.textContent;
    const getDividers = (): DebugElement[] => testingUtils.getAllByCSS('.adf-toolbar-divider');
    const mockImgViewerEditMode = (isEditing: boolean) => {
        const imgViewerMock = jasmine.createSpyObj('ImgViewerComponent', [], {
            isEditing
        });
        component.viewerRenderer.imgViewer = imgViewerMock;
    };
    const dispatchKeyboardEvent = (key: string): KeyboardEvent => {
        const event = new KeyboardEvent('keyup', {
            key
        });
        spyOn(event, 'preventDefault');
        document.dispatchEvent(event);
        return event;
    };

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                MatIconTestingModule,
                ViewerWithCustomToolbarComponent,
                ViewerWithCustomSidebarComponent,
                ViewerWithCustomOpenWithComponent,
                ViewerWithCustomMoreActionsComponent,
                ViewerWithCustomToolbarActionsComponent
            ],
            providers: [MatDialog, { provide: DownloadPromptDialogComponent, useClass: DummyDialogComponent }]
        });

        fixture = TestBed.createComponent(ViewerComponent);
        testingUtils = new UnitTestingUtils(fixture.debugElement);
        component = fixture.componentInstance;
        dialog = TestBed.inject(MatDialog);
        viewUtilService = TestBed.inject(ViewUtilService);
        appConfigService = TestBed.inject(AppConfigService);
        thumbnailService = TestBed.inject(ThumbnailService);
        component.fileName = 'test-file.pdf';

        appConfigService.config = {
            ...appConfigService.config,
            viewer: {
                enableDownloadPrompt: false,
                enableDownloadPromptReminder: false,
                downloadPromptDelay: 3,
                downloadPromptReminderDelay: 2
            }
        };
    });

    afterEach(() => {
        fixture.destroy();
    });

    describe('Mime Type Test', () => {
        it('should mimeType change when blobFile changes', () => {
            const mockSimpleChanges: SimpleChanges = {
                blobFile: new SimpleChange(null, { type: 'image/png' }, true)
            };

            component.ngOnChanges(mockSimpleChanges);
            fixture.detectChanges();

            const viewerRender = testingUtils.getByDirective(ViewerRenderComponent).componentInstance as ViewerRenderComponent;
            expect(viewerRender.mimeType).toBe('image/png');
        });

        it('should strip MIME type parameters from blob type', () => {
            const mockSimpleChanges: SimpleChanges = {
                blobFile: new SimpleChange(null, { type: 'application/pdf;charset=utf-8' }, true)
            };

            component.ngOnChanges(mockSimpleChanges);
            fixture.detectChanges();

            const viewerRender = testingUtils.getByDirective(ViewerRenderComponent).componentInstance as ViewerRenderComponent;
            expect(viewerRender.mimeType).toBe('application/pdf');
        });

        it('should strip MIME type parameters with spaces from blob type', () => {
            const mockSimpleChanges: SimpleChanges = {
                blobFile: new SimpleChange(null, { type: 'image/png; charset=binary' }, true)
            };

            component.ngOnChanges(mockSimpleChanges);
            fixture.detectChanges();

            const viewerRender = testingUtils.getByDirective(ViewerRenderComponent).componentInstance as ViewerRenderComponent;
            expect(viewerRender.mimeType).toBe('image/png');
        });

        it('should handle empty blob type gracefully', () => {
            const mockSimpleChanges: SimpleChanges = {
                blobFile: new SimpleChange(null, { type: '' }, true)
            };

            component.ngOnChanges(mockSimpleChanges);
            fixture.detectChanges();

            const viewerRender = testingUtils.getByDirective(ViewerRenderComponent).componentInstance as ViewerRenderComponent;
            expect(viewerRender.mimeType).toBe('');
        });

        it('should set mimeTypeIconUrl with stripped MIME type from blob', () => {
            spyOn(thumbnailService, 'getMimeTypeIcon').and.returnValue('icon-url');
            const mockSimpleChanges: SimpleChanges = {
                blobFile: new SimpleChange(null, { type: 'application/pdf;charset=utf-8' }, true)
            };

            component.ngOnChanges(mockSimpleChanges);

            expect(thumbnailService.getMimeTypeIcon).toHaveBeenCalledWith('application/pdf');
        });

        it('should set mimeTypeIconUrl when mimeType changes and no nodeMimeType is provided', () => {
            spyOn(thumbnailService, 'getMimeTypeIcon').and.returnValue('image/png');
            const mockSimpleChanges: SimpleChanges = {
                mimeType: new SimpleChange(null, 'image/png', true),
                nodeMimeType: undefined
            };

            component.ngOnChanges(mockSimpleChanges);

            expect(thumbnailService.getMimeTypeIcon).toHaveBeenCalledWith('image/png');
            expect(component.mimeTypeIconUrl).toBe('image/png');
        });

        it('should set mimeTypeIconUrl when nodeMimeType changes', () => {
            spyOn(thumbnailService, 'getMimeTypeIcon').and.returnValue('application/pdf');
            const mockSimpleChanges: SimpleChanges = {
                mimeType: new SimpleChange(null, 'image/png', true),
                nodeMimeType: new SimpleChange(null, 'application/pdf', true)
            };

            component.ngOnChanges(mockSimpleChanges);
            fixture.detectChanges();

            expect(thumbnailService.getMimeTypeIcon).toHaveBeenCalledWith('application/pdf');
            expect(component.mimeTypeIconUrl).toBe('application/pdf');
        });

        it('should reset urlFile and blobFile on onNavigateBeforeClick', () => {
            component.urlFile = 'some-url';
            component.blobFile = new Blob(['content'], { type: 'text/plain' });

            component.onNavigateBeforeClick(new MouseEvent('click'));

            expect(component.urlFile).toBe('');
            expect(component.blobFile).toBeNull();
        });

        it('should reset urlFile and blobFile on onNavigateNextClick', () => {
            component.urlFile = 'some-url';
            component.blobFile = new Blob(['content'], { type: 'text/plain' });

            component.onNavigateNextClick(new MouseEvent('click'));

            expect(component.urlFile).toBe('');
            expect(component.blobFile).toBeNull();
        });
    });

    describe('Display values Tests', () => {
        describe('getDisplayTruncatedValue method', () => {
            it('should return full filename when total length is 80 characters or less', () => {
                const fileShortName = 'shortname.txt';
                component.fileName = fileShortName;
                fixture.detectChanges();

                expect(component.getDisplayTruncatedValue(fileShortName)).toBe(fileShortName);
                expect(getFileName()).toBe(fileShortName);
            });

            it('should truncate filename when total length exceeds 50 characters', () => {
                const longName =
                    'verylongfilenamethatexceedsmaximumlengthallowedverylongfilenamethatexceedsmaximumlengthallowed.verylongextensionnamethatistoolongverylongextensionnamethatistoolong';

                component.fileName = longName;
                fixture.detectChanges();

                const result = component.getDisplayTruncatedValue(longName);

                expect(result).toContain('.....');
                expect(result.length).toBe(50);
            });

            it('should handle empty filename', () => {
                component.fileName = '';
                fixture.detectChanges();

                expect(component.getDisplayTruncatedValue('')).toBe('');
                expect(getFileName()).toBe('');
            });
        });

        describe('fileName setter integration', () => {
            it('should fileName be set by urlFile input if the fileName is not provided as Input', () => {
                component.fileName = '';
                spyOn(viewUtilService, 'getFilenameFromUrl').and.returnValue('fakeFileName.jpeg');
                const mockSimpleChanges = { urlFile: { currentValue: 'https://fakefile.url/fakeFileName.jpeg' } } as unknown as SimpleChanges;

                component.ngOnChanges(mockSimpleChanges);
                fixture.detectChanges();

                expect(getFileName()).toEqual('fakeFileName.jpeg');
            });

            it('should set fileName providing fileName input', () => {
                component.fileName = 'testFileName.jpg';
                spyOn(viewUtilService, 'getFilenameFromUrl').and.returnValue('fakeFileName.jpeg');
                const mockSimpleChanges = { urlFile: { currentValue: 'https://fakefile.url/fakeFileName.jpeg' } } as unknown as SimpleChanges;

                component.ngOnChanges(mockSimpleChanges);
                fixture.detectChanges();

                expect(getFileName()).toEqual('testFileName.jpg');
            });
        });
    });

    describe('displayTitle', () => {
        it('should return full title when total length is 50 characters or less', () => {
            const titleShortName = 'Custom mock title';
            component.title = titleShortName;
            fixture.detectChanges();

            expect(component.getDisplayTruncatedValue(titleShortName)).toBe(titleShortName);
            expect(getTitle()).toBe(titleShortName);
        });

        it('should truncate title when total length exceeds 50 characters', () => {
            const longTitle =
                'verylongTitlethatexceedsmaximumlengthallowedverylongTitlethatexceedsmaximumlengthallowedverylongTitlethatexceedsmaximumlengthallowed';

            component.title = longTitle;
            fixture.detectChanges();

            const result = component.getDisplayTruncatedValue(longTitle);

            expect(result).toContain('.....');
            expect(result.length).toBe(50);
        });

        it('should handle empty title', () => {
            component.title = undefined;
            fixture.detectChanges();

            expect(getTitle()).toBeFalsy();
        });
    });

    describe('Viewer Example Component Rendering', () => {
        it('should use custom toolbar', (done) => {
            const customFixture = TestBed.createComponent(ViewerWithCustomToolbarComponent);
            testingUtils.setDebugElement(customFixture.debugElement);
            customFixture.detectChanges();

            fixture.whenStable().then(() => {
                expect(testingUtils.getByCSS('.custom-toolbar-element')).toBeDefined();
                done();
            });
        });

        it('should use custom toolbar actions', (done) => {
            const customFixture = TestBed.createComponent(ViewerWithCustomToolbarActionsComponent);
            testingUtils.setDebugElement(customFixture.debugElement);
            customFixture.detectChanges();

            fixture.whenStable().then(() => {
                expect(testingUtils.getByCSS('#custom-button')).toBeDefined();
                done();
            });
        });

        it('should use custom info drawer', (done) => {
            const customFixture = TestBed.createComponent(ViewerWithCustomSidebarComponent);
            testingUtils.setDebugElement(customFixture.debugElement);
            customFixture.detectChanges();

            fixture.whenStable().then(() => {
                expect(testingUtils.getByCSS('.custom-info-drawer-element')).toBeDefined();
                done();
            });
        });

        it('should use custom open with menu', (done) => {
            const customFixture = TestBed.createComponent(ViewerWithCustomOpenWithComponent);
            testingUtils.setDebugElement(customFixture.debugElement);
            customFixture.detectChanges();

            fixture.whenStable().then(() => {
                expect(testingUtils.getByCSS('.adf-viewer-container-open-with')).toBeDefined();
                done();
            });
        });

        it('should use custom more actions menu', (done) => {
            const customFixture = TestBed.createComponent(ViewerWithCustomMoreActionsComponent);
            testingUtils.setDebugElement(customFixture.debugElement);
            customFixture.detectChanges();

            fixture.whenStable().then(() => {
                expect(testingUtils.getByCSS('.adf-viewer-container-more-actions')).toBeDefined();
                done();
            });
        });
    });

    describe('Toolbar', () => {
        it('should project element with adf-viewer-toolbar-breadcrumb class into default toolbar', () => {
            const viewerWithBreadcrumbFixture = TestBed.createComponent(ViewerWithBreadcrumbHostComponent);

            viewerWithBreadcrumbFixture.detectChanges();
            expect(
                new UnitTestingUtils(viewerWithBreadcrumbFixture.debugElement).getByCSS('#adf-viewer-toolbar .adf-viewer-toolbar-breadcrumb')
            ).not.toBeNull();
        });

        it('should show only next file button', async () => {
            component.allowNavigate = true;
            component.canNavigateBefore = false;
            component.canNavigateNext = true;

            fixture.detectChanges();
            await fixture.whenStable();

            expect(testingUtils.getByDataAutomationId('adf-toolbar-next-file')).not.toBeNull();
            expect(testingUtils.getByDataAutomationId('adf-toolbar-pref-file')).toBeNull();
        });

        it('should provide tooltip for next file button', async () => {
            component.allowNavigate = true;
            component.canNavigateBefore = false;
            component.canNavigateNext = true;

            fixture.detectChanges();
            await fixture.whenStable();

            expect(testingUtils.getByDataAutomationId('adf-toolbar-next-file').nativeElement.title).toBe('ADF_VIEWER.ACTIONS.NEXT_FILE');
        });

        it('should show only previous file button', async () => {
            component.allowNavigate = true;
            component.canNavigateBefore = true;
            component.canNavigateNext = false;

            fixture.detectChanges();
            await fixture.whenStable();

            expect(testingUtils.getByDataAutomationId('adf-toolbar-next-file')).toBeNull();
            expect(testingUtils.getByDataAutomationId('adf-toolbar-pref-file')).not.toBeNull();
        });

        it('should provide tooltip for the previous file button', async () => {
            component.allowNavigate = true;
            component.canNavigateBefore = true;
            component.canNavigateNext = false;

            fixture.detectChanges();
            await fixture.whenStable();

            expect(testingUtils.getByDataAutomationId('adf-toolbar-pref-file').nativeElement.title).toBe('ADF_VIEWER.ACTIONS.PREV_FILE');
        });

        it('should show both file navigation buttons', async () => {
            component.allowNavigate = true;
            component.canNavigateBefore = true;
            component.canNavigateNext = true;

            fixture.detectChanges();
            await fixture.whenStable();

            expect(testingUtils.getByDataAutomationId('adf-toolbar-next-file')).not.toBeNull();
            expect(testingUtils.getByDataAutomationId('adf-toolbar-pref-file')).not.toBeNull();
        });

        it('should not show navigation buttons', async () => {
            component.allowNavigate = false;

            fixture.detectChanges();
            await fixture.whenStable();

            expect(testingUtils.getByDataAutomationId('adf-toolbar-next-file')).toBeNull();
            expect(testingUtils.getByDataAutomationId('adf-toolbar-pref-file')).toBeNull();
        });

        it('should not show navigation buttons if file is saving', async () => {
            component.allowNavigate = true;
            fixture.detectChanges();
            const viewerRender = testingUtils.getByCSS('adf-viewer-render');

            viewerRender.triggerEventHandler('isSaving', true);
            expect(component.allowNavigate).toBeFalsy();

            viewerRender.triggerEventHandler('isSaving', false);
            expect(component.allowNavigate).toBeTruthy();
        });

        it('should now show navigation buttons even if navigation enabled', async () => {
            component.allowNavigate = true;
            component.canNavigateBefore = false;
            component.canNavigateNext = false;

            fixture.detectChanges();
            await fixture.whenStable();

            expect(testingUtils.getByDataAutomationId('adf-toolbar-next-file')).toBeNull();
            expect(testingUtils.getByDataAutomationId('adf-toolbar-pref-file')).toBeNull();
        });

        it('should render fullscreen button', () => {
            expect(testingUtils.getByDataAutomationId('adf-toolbar-fullscreen')).toBeDefined();
        });

        it('should render close viewer button if it is not a shared link', (done) => {
            component.closeButtonPosition = CloseButtonPosition.Left;
            fixture.detectChanges();
            fixture.whenStable().then(() => {
                fixture.detectChanges();
                expect(testingUtils.getByDataAutomationId('adf-toolbar-left-back')).not.toBeNull();
                done();
            });
        });

        it('should display two toolbar dividers by default when close button is visible', () => {
            component.allowGoBack = true;
            component.showToolbar = true;
            component.closeButtonPosition = CloseButtonPosition.Right;
            fixture.detectChanges();
            const dividers = getDividers();
            expect(dividers.length).toBe(2);
        });

        it('should display only one toolbar divider when close button is hidden', () => {
            component.allowGoBack = false;
            component.showToolbar = true;
            fixture.detectChanges();
            const dividers = getDividers();
            expect(dividers.length).toBe(1);
        });

        it('should not display any toolbar dividers when showToolbarDividers param is set to false', () => {
            component.showToolbarDividers = false;
            component.showToolbar = true;
            component.allowGoBack = true;
            fixture.detectChanges();
            const dividers = getDividers();
            expect(dividers.length).toBe(0);
        });
    });

    describe('Base component', () => {
        beforeEach(() => {
            component.mimeType = 'application/pdf';

            fixture.detectChanges();
        });

        describe('SideBar Test', () => {
            it('should NOT display sidebar if is not allowed', (done) => {
                fixture.componentRef.setInput('showRightSidebar', true);
                fixture.componentRef.setInput('allowRightSidebar', false);
                fixture.detectChanges();

                fixture.whenStable().then(() => {
                    expect(testingUtils.getByCSS('#adf-right-sidebar')).toBeNull();
                    done();
                });
            });

            it('should display sidebar on the right side', (done) => {
                fixture.componentRef.setInput('allowRightSidebar', true);
                fixture.componentRef.setInput('showRightSidebar', true);
                fixture.detectChanges();

                fixture.whenStable().then(() => {
                    const sidebar = testingUtils.getByCSS('#adf-right-sidebar').nativeElement;
                    expect(getComputedStyle(sidebar).order).toEqual('4');
                    done();
                });
            });

            it('should NOT display left sidebar if is not allowed', (done) => {
                fixture.componentRef.setInput('showLeftSidebar', true);
                fixture.componentRef.setInput('allowLeftSidebar', false);
                fixture.detectChanges();

                fixture.whenStable().then(() => {
                    expect(testingUtils.getByCSS('#adf-left-sidebar')).toBeNull();
                    done();
                });
            });

            it('should display sidebar on the left side', (done) => {
                fixture.componentRef.setInput('allowLeftSidebar', true);
                fixture.componentRef.setInput('showLeftSidebar', true);
                fixture.detectChanges();

                fixture.whenStable().then(() => {
                    const sidebar = testingUtils.getByCSS('#adf-left-sidebar').nativeElement;
                    expect(getComputedStyle(sidebar).order).toEqual('1');
                    done();
                });
            });
        });

        describe('Info Button', () => {
            const infoButton = () => testingUtils.getByDataAutomationId('adf-toolbar-sidebar');

            it('should NOT display info button on the right side', () => {
                fixture.componentRef.setInput('allowRightSidebar', true);
                fixture.componentRef.setInput('hideInfoButton', true);
                fixture.detectChanges();

                expect(infoButton()).toBeNull();
            });

            it('should display info button on the right side', () => {
                fixture.componentRef.setInput('allowRightSidebar', true);
                fixture.componentRef.setInput('hideInfoButton', false);
                fixture.detectChanges();

                expect(infoButton()).not.toBeNull();
            });
        });

        describe('View', () => {
            describe('Overlay mode true', () => {
                beforeEach(() => {
                    fixture.componentRef.setInput('overlayMode', true);
                    fixture.componentRef.setInput('fileName', 'fake-test-file.pdf');
                    fixture.detectChanges();
                });

                it('should header be present if is overlay mode', () => {
                    expect(testingUtils.getByCSS('.adf-viewer-toolbar')).not.toBeNull();
                });

                it('should file name be present if is overlay mode ', async () => {
                    const mockSimpleChanges: SimpleChanges = {
                        blobFile: new SimpleChange(null, { type: 'image/png' }, true)
                    };
                    component.ngOnChanges(mockSimpleChanges);
                    fixture.detectChanges();
                    await fixture.whenStable();
                    expect(getFileName()).toEqual('fake-test-file.pdf');
                });

                it('should Close button be present if overlay mode', async () => {
                    fixture.detectChanges();
                    await fixture.whenStable();
                    expect(testingUtils.getByCSS('.adf-viewer-close-button')).not.toBeNull();
                });

                it('should Click on close button hide the viewer', async () => {
                    testingUtils.clickByCSS('.adf-viewer-close-button');
                    fixture.detectChanges();

                    await fixture.whenStable();
                    expect(testingUtils.getByCSS('.adf-viewer-content')).toBeNull();
                });

                it('should Esc button hide the viewer', async () => {
                    EventMock.keyDown(27);

                    fixture.detectChanges();

                    await fixture.whenStable();
                    expect(testingUtils.getByCSS('.adf-viewer-content')).toBeNull();
                });

                it('should not close the viewer on Escape event if dialog was opened', (done) => {
                    const event = new KeyboardEvent('keydown', {
                        bubbles: true,
                        keyCode: 27
                    } as KeyboardEventInit);

                    const dialogReference = dialog.open(DummyDialogComponent);

                    dialogReference.afterClosed().subscribe(() => {
                        EventMock.keyDown(27);
                        fixture.detectChanges();
                        expect(testingUtils.getByCSS('.adf-viewer-content')).toBeNull();
                        done();
                    });

                    fixture.detectChanges();

                    document.body.dispatchEvent(event);
                    fixture.detectChanges();
                    expect(testingUtils.getByCSS('.adf-viewer-content')).not.toBeNull();
                });
            });

            describe('Overlay mode false', () => {
                beforeEach(() => {
                    fixture.componentRef.setInput('overlayMode', false);
                    fixture.detectChanges();
                });

                it('should Esc button not hide the viewer if is not overlay mode', (done) => {
                    EventMock.keyDown(27);

                    fixture.detectChanges();

                    fixture.whenStable().then(() => {
                        expect(testingUtils.getByCSS('.adf-viewer-content')).not.toBeNull();
                        done();
                    });
                });
            });
        });

        describe('Attribute', () => {
            it('should showViewer default value  be true', () => {
                expect(component.showViewer).toBe(true);
            });

            it('should viewer be hide if showViewer value is false', () => {
                fixture.componentRef.setInput('showViewer', false);

                fixture.detectChanges();
                expect(testingUtils.getByCSS('.adf-viewer-content')).toBeNull();
            });
        });

        describe('Close Button', () => {
            const getRightCloseButton = () => testingUtils.getByDataAutomationId('adf-toolbar-right-back');
            const getLeftCloseButton = () => testingUtils.getByDataAutomationId('adf-toolbar-left-back');

            it('should show close button on left side when closeButtonPosition is left and allowGoBack is true', () => {
                fixture.componentRef.setInput('allowGoBack', true);
                fixture.componentRef.setInput('closeButtonPosition', CloseButtonPosition.Left);
                fixture.detectChanges();

                expect(getLeftCloseButton()).not.toBeNull();
                expect(getRightCloseButton()).toBeNull();
            });

            it('should show close button on right side when closeButtonPosition is right and allowGoBack is true', () => {
                fixture.componentRef.setInput('allowGoBack', true);
                fixture.componentRef.setInput('closeButtonPosition', CloseButtonPosition.Right);
                fixture.detectChanges();

                expect(getRightCloseButton()).not.toBeNull();
                expect(getLeftCloseButton()).toBeNull();
            });

            it('should hide close button allowGoBack is false', () => {
                fixture.componentRef.setInput('allowGoBack', false);
                fixture.detectChanges();

                expect(getRightCloseButton()).toBeNull();
                expect(getLeftCloseButton()).toBeNull();
            });
        });

        describe('Viewer component - Full Screen Mode - Mocking fixture element', () => {
            beforeEach(() => {
                fixture = TestBed.createComponent(ViewerComponent);
                component = fixture.componentInstance;
                component.showToolbar = true;
                component.mimeType = 'application/pdf';
                fixture.detectChanges();
            });

            it('should request only if enabled', () => {
                const domElement = jasmine.createSpyObj('el', ['requestFullscreen']);
                spyOn(fixture.nativeElement, 'querySelector').and.returnValue(domElement);

                component.allowFullScreen = false;
                component.enterFullScreen();

                expect(domElement.requestFullscreen).not.toHaveBeenCalled();
            });

            it('should use standard mode', () => {
                const domElement = jasmine.createSpyObj('el', ['requestFullscreen']);
                spyOn(fixture.nativeElement, 'querySelector').and.returnValue(domElement);

                component.enterFullScreen();
                expect(domElement.requestFullscreen).toHaveBeenCalled();
            });

            it('should use webkit prefix', () => {
                const domElement = jasmine.createSpyObj('el', ['webkitRequestFullscreen']);
                spyOn(fixture.nativeElement, 'querySelector').and.returnValue(domElement);

                component.enterFullScreen();
                expect(domElement.webkitRequestFullscreen).toHaveBeenCalled();
            });

            it('should use moz prefix', () => {
                const domElement = jasmine.createSpyObj('el', ['mozRequestFullScreen']);
                spyOn(fixture.nativeElement, 'querySelector').and.returnValue(domElement);

                component.enterFullScreen();
                expect(domElement.mozRequestFullScreen).toHaveBeenCalled();
            });

            it('should use ms prefix', () => {
                const domElement = jasmine.createSpyObj('el', ['msRequestFullscreen']);
                spyOn(fixture.nativeElement, 'querySelector').and.returnValue(domElement);

                component.enterFullScreen();
                expect(domElement.msRequestFullscreen).toHaveBeenCalled();
            });
        });
    });

    describe('Download Prompt Dialog', () => {
        let dialogOpenSpy: jasmine.Spy;

        beforeEach(() => {
            appConfigService.config = {
                ...appConfigService.config,
                viewer: {
                    enableDownloadPrompt: true,
                    enableDownloadPromptReminder: true,
                    downloadPromptDelay: 3,
                    downloadPromptReminderDelay: 2
                }
            };
            dialogOpenSpy = spyOn(dialog, 'open').and.returnValue({ afterClosed: () => of(null) } as ReturnType<MatDialog['open']>);
            component.urlFile = undefined;
            component.clearDownloadPromptTimeouts();
        });

        it('should configure initial timeout to display non responsive dialog when initialising component', () => {
            fixture.detectChanges();
            expect(component.downloadPromptTimer).toBeDefined();
        });

        it('should configure reminder timeout to display non responsive dialog after initial dialog', fakeAsync(() => {
            dialogOpenSpy.and.returnValue({ afterClosed: () => of(DownloadPromptActions.WAIT) } as ReturnType<MatDialog['open']>);
            fixture.detectChanges();
            tick(3000);
            expect(component.downloadPromptReminderTimer).toBeDefined();
            dialogOpenSpy.and.returnValue({ afterClosed: () => of(null) } as ReturnType<MatDialog['open']>);
            flush();
            discardPeriodicTasks();
        }));

        it('should show initial non responsive dialog after initial timeout', fakeAsync(() => {
            fixture.detectChanges();
            tick(3000);
            fixture.detectChanges();
            expect(dialogOpenSpy).toHaveBeenCalled();
        }));

        it('should not show non responsive dialog if blobFile was provided', fakeAsync(() => {
            component.blobFile = new Blob(['mock content'], { type: 'text/plain' });
            fixture.detectChanges();
            tick(3000);
            fixture.detectChanges();
            expect(dialogOpenSpy).not.toHaveBeenCalled();
        }));

        it('should show reminder non responsive dialog after initial dialog', fakeAsync(() => {
            dialogOpenSpy.and.returnValue({ afterClosed: () => of(DownloadPromptActions.WAIT) } as ReturnType<MatDialog['open']>);
            fixture.detectChanges();
            tick(3000);
            expect(dialogOpenSpy).toHaveBeenCalled();

            dialogOpenSpy.and.returnValue({ afterClosed: () => of(null) } as ReturnType<MatDialog['open']>);
            tick(2000);
            expect(dialogOpenSpy).toHaveBeenCalledTimes(2);

            flush();
            discardPeriodicTasks();
        }));

        it('should emit downloadFileEvent when DownloadPromptDialog return DownloadPromptActions.DOWNLOAD on close', fakeAsync(() => {
            dialogOpenSpy.and.returnValue({ afterClosed: () => of(DownloadPromptActions.DOWNLOAD) } as ReturnType<MatDialog['open']>);
            spyOn(component.downloadFile, 'emit');
            fixture.detectChanges();
            tick(3000);
            fixture.detectChanges();

            expect(component.downloadFile.emit).toHaveBeenCalled();
        }));

        it('should hide the viewer when DownloadPromptDialog returns DownloadPromptActions.DOWNLOAD', fakeAsync(() => {
            dialogOpenSpy.and.returnValue({ afterClosed: () => of(DownloadPromptActions.DOWNLOAD) } as ReturnType<MatDialog['open']>);
            fixture.autoDetectChanges();
            expect(testingUtils.getByCSS('.adf-viewer-content')).not.toBeNull();

            tick(3000);

            expect(testingUtils.getByCSS('.adf-viewer-content')).toBeNull();
        }));
    });

    describe('keyboard events', () => {
        it('should do nothing when default was already prevented', () => {
            spyOn(component, 'onNavigateBeforeClick').and.callThrough();
            spyOn(component, 'onNavigateNextClick').and.callThrough();
            spyOn(component, 'enterFullScreen').and.callThrough();

            const event = new KeyboardEvent('keyup', {
                key: 'a'
            });

            event.preventDefault();
            document.dispatchEvent(event);
            fixture.detectChanges();

            expect(component.onNavigateBeforeClick).not.toHaveBeenCalled();
            expect(component.onNavigateNextClick).not.toHaveBeenCalled();
            expect(component.enterFullScreen).not.toHaveBeenCalled();
        });

        it('should enter full screen mode when ctrl + F is pressed', () => {
            spyOn(component, 'enterFullScreen').and.callThrough();

            const event = new KeyboardEvent('keyup', {
                code: 'KeyF',
                ctrlKey: true
            });
            spyOn(event, 'preventDefault');
            document.dispatchEvent(event);
            fixture.detectChanges();

            expect(event.preventDefault).toHaveBeenCalled();
            expect(component.enterFullScreen).toHaveBeenCalled();
        });

        it('should navigate before when left arrow is pressed', () => {
            component.canNavigateBefore = true;
            spyOn(component, 'onNavigateBeforeClick').and.callThrough();

            fixture.detectChanges();
            mockImgViewerEditMode(true);
            const event = dispatchKeyboardEvent('ArrowLeft');
            fixture.detectChanges();

            expect(event.preventDefault).not.toHaveBeenCalled();
            expect(component.onNavigateBeforeClick).not.toHaveBeenCalled();

            mockImgViewerEditMode(false);
            const event2 = dispatchKeyboardEvent('ArrowLeft');
            fixture.detectChanges();

            expect(event2.preventDefault).toHaveBeenCalled();
            expect(component.onNavigateBeforeClick).toHaveBeenCalledWith(event2);
        });

        it('should navigate next when right arrow is pressed', () => {
            component.canNavigateNext = true;
            spyOn(component, 'onNavigateNextClick').and.callThrough();

            fixture.detectChanges();
            mockImgViewerEditMode(true);
            const event = dispatchKeyboardEvent('ArrowRight');
            fixture.detectChanges();

            expect(event.preventDefault).not.toHaveBeenCalled();
            expect(component.onNavigateNextClick).not.toHaveBeenCalled();

            mockImgViewerEditMode(false);
            const event2 = dispatchKeyboardEvent('ArrowRight');
            fixture.detectChanges();

            expect(event2.preventDefault).toHaveBeenCalled();
            expect(component.onNavigateNextClick).toHaveBeenCalledWith(event2);
        });
    });
});

@Component({
    selector: 'adf-mock-pdf-viewer',
    changeDetection: ChangeDetectionStrategy.Eager,
    template: ''
})
class MockPdfViewerComponent implements PdfViewerRef {
    @Input() urlFile = '';
    @Input() blobFile: Blob;
    @Input() fileName = '';
    @Input() allowThumbnails = false;
    @Input() thumbnailsTemplate: TemplateRef<unknown> = null;
    @Input() cacheType = '';
    @Output() pagesLoaded = new EventEmitter<void>();
    @Output() error = new EventEmitter<void>();
    @Output() close = new EventEmitter<void>();
}

describe('ViewerComponent with PDF viewer', () => {
    let fixture: ComponentFixture<ViewerComponent<unknown>>;
    let testingUtils: UnitTestingUtils;

    const getSpinner = () => testingUtils.getByCSS('.adf-viewer-render-main-loader');
    const getPdfViewer = (): MockPdfViewerComponent => fixture.debugElement.query(By.directive(MockPdfViewerComponent)).componentInstance;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [MatIconTestingModule],
            providers: [MatDialog, { provide: PDF_VIEWER_COMPONENT, useValue: MockPdfViewerComponent }]
        });

        fixture = TestBed.createComponent(ViewerComponent);
        testingUtils = new UnitTestingUtils(fixture.debugElement);
        fixture.componentRef.setInput('blobFile', new Blob(['%PDF'], { type: 'application/pdf' }));
        fixture.componentRef.setInput('fileName', 'file.pdf');
        fixture.autoDetectChanges();
    });

    afterEach(() => {
        fixture.destroy();
    });

    it('should show the spinner until the PDF viewer emits pagesLoaded', async () => {
        await fixture.whenStable();
        expect(getSpinner()).not.toBeNull();
    });

    it('should hide the spinner when the PDF viewer emits pagesLoaded', async () => {
        await fixture.whenStable();
        getPdfViewer().pagesLoaded.emit();
        await fixture.whenStable();

        expect(getSpinner()).toBeNull();
    });

    it('should hide the spinner and show the unknown format view when the PDF viewer emits error', async () => {
        await fixture.whenStable();
        getPdfViewer().error.emit();
        await fixture.whenStable();

        expect(getSpinner()).toBeNull();
        expect(testingUtils.getByCSS('adf-viewer-unknown-format')).not.toBeNull();
    });
});
