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

import { TestBed, ComponentFixture } from '@angular/core/testing';
import { AppConfigService, LayoutContainerComponent, UnitTestingUtils } from '@alfresco/adf-core';
import { ShellLayoutComponent } from './shell.component';
import { provideRouter, RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { ShellAppService, SHELL_APP_SERVICE, SHELL_NAVBAR_SMALL_SCREEN_BREAKPOINT } from '../../services/shell-app.service';
import { RouterTestingHarness } from '@angular/router/testing';

describe('AppLayoutComponent', () => {
    let fixture: ComponentFixture<ShellLayoutComponent>;
    let component: ShellLayoutComponent;
    let appConfig: AppConfigService;
    let shellAppService: ShellAppService;
    let routerHarness: RouterTestingHarness;
    let testingUtils: UnitTestingUtils;

    const initializeShellComponent = (breakpoint?: number): void => {
        if (breakpoint !== undefined) {
            TestBed.overrideProvider(SHELL_NAVBAR_SMALL_SCREEN_BREAKPOINT, { useValue: breakpoint });
        }
        fixture = TestBed.createComponent(ShellLayoutComponent);
        component = fixture.componentInstance;
        testingUtils = new UnitTestingUtils(fixture.debugElement);
    };

    beforeEach(() => {
        const shellService: ShellAppService = {
            pageHeading$: of('Title'),
            hideSidenavConditions: [],
            minimizeSidenavConditions: [],
            preferencesService: {
                get: () => 'true',
                set: () => {}
            }
        };

        TestBed.configureTestingModule({
            imports: [RouterModule.forChild([]), ShellLayoutComponent],
            providers: [
                {
                    provide: SHELL_APP_SERVICE,
                    useValue: shellService
                },
                provideRouter([{ path: 'minimize', component: ShellLayoutComponent }])
            ]
        });
    });

    describe('sidenav state', () => {
        beforeEach(async () => {
            initializeShellComponent();
            appConfig = TestBed.inject(AppConfigService);
            shellAppService = TestBed.inject(SHELL_APP_SERVICE);
            routerHarness = await RouterTestingHarness.create();
        });

        beforeEach(() => {
            appConfig.config.languages = [];
            appConfig.config.locale = 'en';
        });

        it('should get state from configuration', () => {
            appConfig.config.sideNav = {
                expandedSidenav: false,
                preserveState: false
            };

            fixture.detectChanges();

            expect(component.expandedSidenav).toBe(false);
        });

        it('should resolve state to true is no configuration', () => {
            appConfig.config.sidenav = {};

            fixture.detectChanges();

            expect(component.expandedSidenav).toBe(true);
        });

        it('should get state from user settings as true', () => {
            appConfig.config.sideNav = {
                expandedSidenav: false,
                preserveState: true
            };

            spyOn(shellAppService.preferencesService, 'get').and.callFake((key) => {
                if (key === 'expandedSidenav') {
                    return 'true';
                }
                return 'false';
            });

            fixture.detectChanges();

            expect(component.expandedSidenav).toBe(true);
        });

        it('should get state from user settings as false', () => {
            appConfig.config.sidenav = {
                expandedSidenav: false,
                preserveState: true
            };

            spyOn(shellAppService.preferencesService, 'get').and.callFake((key) => {
                if (key === 'expandedSidenav') {
                    return 'false';
                }
                return 'true';
            });

            fixture.detectChanges();

            expect(component.expandedSidenav).toBe(false);
        });

        it('should close menu on mobile screen size', () => {
            component.minimizeSidenav = false;
            component.layout.container = {
                isMobileScreenSize: true,
                toggleMenu: () => {}
            };

            spyOn(component.layout.container, 'toggleMenu');
            fixture.detectChanges();

            component.hideMenu({ preventDefault: () => {} } as any);

            expect(component.layout.container.toggleMenu).toHaveBeenCalled();
        });

        it('should close menu on mobile screen size also when minimizeSidenav true', () => {
            fixture.detectChanges();
            component.minimizeSidenav = true;
            component.layout.container = {
                isMobileScreenSize: true,
                toggleMenu: () => {}
            };

            spyOn(component.layout.container, 'toggleMenu');
            fixture.detectChanges();

            component.hideMenu({ preventDefault: () => {} } as any);

            expect(component.layout.container.toggleMenu).toHaveBeenCalled();
        });

        it('should minimize menu when navigates to minimize url', async () => {
            shellAppService.minimizeSidenavConditions = ['/minimize'];
            component.layout.container = {
                isMobileScreenSize: false,
                isMenuMinimized: false,
                toggleMenu: () => {}
            };

            spyOn(component.layout.container, 'toggleMenu');

            fixture.detectChanges();
            await routerHarness.navigateByUrl('/minimize');
            fixture.detectChanges();

            expect(component.minimizeSidenav).toBeTrue();
            expect(component.layout.isMenuMinimized).toBeTrue();
            expect(component.layout.container.toggleMenu).toHaveBeenCalled();
        });

        it('should not minimize menu again when previous and current route contain minimize url', async () => {
            shellAppService.minimizeSidenavConditions = ['/minimize'];
            component.layout.container = {
                isMobileScreenSize: false,
                isMenuMinimized: false,
                toggleMenu: () => {}
            };

            fixture.detectChanges();
            await routerHarness.navigateByUrl('/minimize?query=123');
            fixture.detectChanges();

            expect(component.minimizeSidenav).toBeTrue();

            await routerHarness.navigateByUrl('/minimize?query=456');
            fixture.detectChanges();

            expect(component.minimizeSidenav).toBeFalse();
        });
    });

    describe('skip to main content', () => {
        let skipLinkElement: HTMLAnchorElement;

        beforeEach(() => {
            initializeShellComponent();
            fixture.detectChanges();
            skipLinkElement = testingUtils.getByCSS('.adf-skip-link').nativeElement;
        });

        it('should have anchor tag', () => {
            expect(skipLinkElement.tagName).toBe('A');
        });

        it('should send focus to main content', () => {
            const id = component.layout.container.mainContentId;
            const mainContentElement = jasmine.createSpyObj<HTMLElement>('mainContent', ['focus']);
            spyOn(document, 'getElementById').and.callThrough().withArgs(id).and.returnValue(mainContentElement);

            skipLinkElement.click();

            expect(document.getElementById).toHaveBeenCalledWith(id);
            expect(mainContentElement.focus).toHaveBeenCalled();
            expect(skipLinkElement.getAttribute('href')).toBe(`#${id}`);
        });

        it('should focus on its own layout rather than a duplicate layout', () => {
            const fakeLayout = TestBed.createComponent(LayoutContainerComponent);
            document.body.appendChild(fakeLayout.nativeElement);
            fakeLayout.detectChanges();

            document.body.appendChild(fixture.nativeElement);
            fixture.detectChanges();

            const layoutId = component.layout.container.mainContentId;

            skipLinkElement.click();
            fixture.detectChanges();

            expect(layoutId).not.toBe(fakeLayout.componentInstance.mainContentId);
            expect(document.activeElement?.id).toBe(layoutId);

            fakeLayout.destroy();
        });
    });

    describe('SidenavLayout', () => {
        it('should have assigned correct stepOver by default', () => {
            initializeShellComponent();

            fixture.detectChanges();
            expect(component.layout.stepOver).toBe(600);
        });

        it('should have assigned correct stepOver based on configured value', () => {
            const breakpoint = 800;
            initializeShellComponent(breakpoint);

            fixture.detectChanges();
            expect(component.layout.stepOver).toBe(breakpoint);
        });
    });
});
