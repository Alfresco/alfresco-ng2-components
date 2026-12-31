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

import { NgClass, NgStyle, NgTemplateOutlet } from '@angular/common';
import {
    ANIMATION_MODULE_TYPE,
    ChangeDetectorRef,
    Component,
    DestroyRef,
    DoCheck,
    effect,
    ErrorHandler,
    inject,
    InjectionToken,
    Injector,
    input,
    Input,
    OnChanges,
    OnDestroy,
    OnInit,
    signal,
    SimpleChanges,
    untracked,
    ViewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, isObservable, Observable, Subscription } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MAT_TABS_CONFIG, MatTabGroup, MatTabsModule } from '@angular/material/tabs';
import { TranslatePipe } from '@ngx-translate/core';
import { FormInvocationResult, FormRulesManager, formRulesManagerFactory } from '../models/form-rules.model';
import { FormWriteContext, FormResetResult } from '../models/form-state.model';
import { NotificationService } from '../../notifications/services/notification.service';
import { FormRendererInvocationLifecycle } from './form-renderer-invocation-lifecycle';
import { injectFormInstanceResetEnabled } from '../services/provide-form-instance-reset';
import { FormService } from '../services/form.service';
import { WidgetVisibilityService } from '../services/widget-visibility.service';
import { FormFieldComponent } from './form-field/form-field.component';
import { FORM_FIELD_MODEL_RENDER_MIDDLEWARE, FormFieldModelRenderMiddleware } from './middlewares/middleware';
import { ContainerModel, FormFieldModel, FormModel, FormOutcomeModel, TabModel, RepeatWidgetComponent } from './widgets';
import { HeaderWidgetComponent } from './widgets/header/header.widget';
import { FormSectionComponent } from './form-section/form-section.component';
import { DecimalRenderMiddlewareService } from './middlewares/decimal-middleware.service';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../../../lib/dialogs/confirm-dialog/confirm.dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { IconModule } from '../../icon/icon.module';
import { FormLayoutColumn, getFormLayoutColumnWidth } from './helpers/column-width';
import { RepeatableRowLabelPipe } from '../pipes/repeatable-row-label.pipe';

export const ADF_MULTI_TAB_VALIDATION_INDICATORS_ENABLED = new InjectionToken<Observable<boolean> | boolean>(
    'ADF_MULTI_TAB_VALIDATION_INDICATORS_ENABLED'
);

const toAnimationDuration = (value: string): string => (/^\d+$/.test(value) ? `${value}ms` : value);

@Component({
    selector: 'adf-form-renderer',
    templateUrl: './form-renderer.component.html',
    styleUrl: './form-renderer.component.scss',
    providers: [
        {
            provide: FormRulesManager,
            useFactory: formRulesManagerFactory,
            deps: [Injector]
        },
        {
            provide: FORM_FIELD_MODEL_RENDER_MIDDLEWARE,
            useClass: DecimalRenderMiddlewareService,
            multi: true
        }
    ],
    imports: [
        MatTabsModule,
        NgTemplateOutlet,
        TranslatePipe,
        MatButtonModule,
        IconModule,
        NgStyle,
        FormFieldComponent,
        FormsModule,
        NgClass,
        HeaderWidgetComponent,
        FormSectionComponent,
        RepeatWidgetComponent,
        MatTooltipModule,
        RepeatableRowLabelPipe
    ],
    encapsulation: ViewEncapsulation.None
})
export class FormRendererComponent<T> implements OnChanges, OnInit, DoCheck, OnDestroy {
    private readonly middlewareServices = inject<FormFieldModelRenderMiddleware[]>(FORM_FIELD_MODEL_RENDER_MIDDLEWARE, { optional: true }) ?? [];

    public readonly formService = inject(FormService);
    private readonly formRulesManager = inject(FormRulesManager<T>);
    private readonly visibilityService = inject(WidgetVisibilityService);
    private readonly dialog = inject(MatDialog);
    private readonly cdr = inject(ChangeDetectorRef);
    private readonly destroyRef = inject(DestroyRef);
    private readonly notificationService = inject(NotificationService);
    private readonly errorHandler = inject(ErrorHandler);
    private readonly formInstanceResetEnabled = injectFormInstanceResetEnabled();
    private readonly invocations = new FormRendererInvocationLifecycle(this, {
        rulesManager: this.formRulesManager,
        notificationService: this.notificationService,
        errorHandler: this.errorHandler,
        instanceResetEnabled: this.formInstanceResetEnabled
    });

    @Input({ required: true })
    set formDefinition(formDefinition: FormModel) {
        if (this._formDefinition !== formDefinition) {
            this.invocations.rebind(this._formDefinition, formDefinition);
            this.renderedStickyTabIds.set(new Set());
            this.stickyTabSlideDirection.set(null);
        }
        this._formDefinition = formDefinition;
        this.syncCurrentTabIndex();
    }

    get formDefinition(): FormModel {
        return this._formDefinition;
    }

    /** Revision of the rendered form definition. Falls back to the form definition version when not set. */
    readonly documentVersion = input<string | number | undefined>();

    cancelInvocation(): void {
        this.invocations.cancel();
    }

    dispatchRulesOnlyOutcome(
        outcome: FormOutcomeModel,
        notify: (result: FormInvocationResult) => void,
        isHostCurrent: () => boolean = () => true,
        resetCapability?: (context: FormWriteContext) => Promise<FormResetResult>
    ): boolean {
        return this.invocations.dispatch({ outcome, notify, isHostCurrent, resetCapability });
    }

    @Input()
    readOnly = false;

    @ViewChild(MatTabGroup)
    set tabGroup(tabGroup: MatTabGroup | undefined) {
        this.tabGroupSelectionSubscription?.unsubscribe();
        this._tabGroup = tabGroup;

        if (tabGroup) {
            this.syncCurrentTabIndex(tabGroup.selectedIndex);
            this.tabGroupSelectionSubscription = tabGroup.selectedIndexChange.subscribe((index) => this.syncCurrentTabIndex(index));
        }
    }

    get tabGroup(): MatTabGroup {
        return this._tabGroup as MatTabGroup;
    }

    readonly tabValidationIndicatorsEnabled = signal(false);

    readonly renderedStickyTabIds = signal(new Set<string>());
    readonly stickyTabSlideDirection = signal<'left' | 'right' | null>(null);
    readonly stickyTabAnimationDuration = toAnimationDuration(inject(MAT_TABS_CONFIG, { optional: true })?.animationDuration ?? '500ms');

    private readonly stickyTabAnimationsDisabled =
        inject(MATERIAL_ANIMATIONS, { optional: true })?.animationsDisabled ||
        inject(ANIMATION_MODULE_TYPE, { optional: true }) === 'NoopAnimations' ||
        this.stickyTabAnimationDuration === '0ms' ||
        this.stickyTabAnimationDuration === '0s';

    private readonly currentTabIndex = signal(0);
    private readonly selectedStickyTabId = signal<string | null>(null);
    private _formDefinition: FormModel;
    private _tabGroup?: MatTabGroup;
    private tabGroupSelectionSubscription?: Subscription;

    get canNavigateNext(): boolean {
        return this.selectedTabIndex < this.visibleTabCount - 1;
    }

    get canNavigatePrevious(): boolean {
        return this.selectedTabIndex > 0;
    }

    get visibleTabCount(): number {
        return this.visibleTabs().length;
    }

    get selectedTabIndex(): number {
        return this.stickyTabs ? this.getSelectedStickyTabIndex() : this.currentTabIndex();
    }

    debugMode: boolean;

    fields: FormFieldModel[];

    get stickyTabs(): boolean {
        return this.formDefinition?.json?.stickyTabs === true;
    }

    constructor() {
        const tabValidationIndicatorsToken = inject(ADF_MULTI_TAB_VALIDATION_INDICATORS_ENABLED, { optional: true });

        if (tabValidationIndicatorsToken != null) {
            if (isObservable(tabValidationIndicatorsToken)) {
                tabValidationIndicatorsToken.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((enabled) => {
                    this.tabValidationIndicatorsEnabled.set(enabled ?? false);
                });
            } else {
                this.tabValidationIndicatorsEnabled.set(tabValidationIndicatorsToken);
            }
        }

        effect(() => {
            const version = this.invocations.explicitDocumentVersion();
            untracked(() => this.invocations.observeDocumentVersion(version));
        });

        effect(() => {
            const enabled = this.formInstanceResetEnabled();
            untracked(() => this.invocations.observeInstanceReset(enabled));
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['readOnly']?.currentValue) {
            this.invocations.cancelForReadOnly();
        }
    }

    ngOnInit(): void {
        this.runMiddlewareServices();
        if (!this.readOnly) {
            this.formRulesManager.initialize(this.formDefinition);
            this.formDefinition?.validateForm();
        }

        this.formService.formRulesEvent
            .pipe(
                filter((event) => !!event?.type && event.form?.id === this.formDefinition?.id),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe((event) => {
                if (event.type === 'fieldValueChanged') {
                    this.visibilityService.refreshVisibility(this.formDefinition);
                }
                this.formDefinition?.validateForm();
            });

        this.formService.formState.commits
            .pipe(
                filter(({ field }) => field.form === this.formDefinition),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(() => this.cdr.markForCheck());
    }

    ngDoCheck(): void {
        if (this.stickyTabs) {
            this.pinSelectedStickyTab();
        }
    }

    ngOnDestroy() {
        this.invocations.destroy();
        this.tabGroupSelectionSubscription?.unsubscribe();
        this.formRulesManager.destroy();
    }

    hasTabs(): boolean {
        return this.formDefinition?.tabs && this.formDefinition.tabs.length > 0;
    }

    visibleTabs(): TabModel[] {
        return this.formDefinition?.tabs?.filter((tab) => tab.isVisible) ?? [];
    }

    selectStickyTab(index: number): void {
        const tabs = this.visibleTabs();
        const currentIndex = this.getSelectedStickyTabIndex();

        if (!this.stickyTabAnimationsDisabled && index !== currentIndex) {
            this.stickyTabSlideDirection.set(index > currentIndex ? 'right' : 'left');
        }

        const renderedTabIds = [tabs[currentIndex]?.id, tabs[index]?.id].filter((id) => id != null);

        this.renderedStickyTabIds.update((ids) => new Set([...ids, ...renderedTabIds]));
        this.syncCurrentTabIndex(index);
        this.selectedStickyTabId.set(tabs[this.currentTabIndex()]?.id ?? null);
    }

    navigateToNextTab(): void {
        if (this.stickyTabs && this.canNavigateNext) {
            this.selectStickyTab(this.selectedTabIndex + 1);
        } else if (this.tabGroup && this.canNavigateNext) {
            this.tabGroup.selectedIndex = (this.tabGroup.selectedIndex ?? 0) + 1;
            this.syncCurrentTabIndex(this.tabGroup.selectedIndex);
        }
    }

    navigateToPreviousTab(): void {
        if (this.stickyTabs && this.canNavigatePrevious) {
            this.selectStickyTab(this.selectedTabIndex - 1);
        } else if (this.tabGroup && this.canNavigatePrevious) {
            this.tabGroup.selectedIndex = (this.tabGroup.selectedIndex ?? 0) - 1;
            this.syncCurrentTabIndex(this.tabGroup.selectedIndex);
        }
    }

    private pinSelectedStickyTab(): void {
        const selectedIndex = this.getSelectedStickyTabIndex();
        const selectedTabId = this.visibleTabs()[selectedIndex]?.id ?? null;

        if (selectedTabId !== this.selectedStickyTabId()) {
            this.selectedStickyTabId.set(selectedTabId);
            this.stickyTabSlideDirection.set(null);
        }
        if (selectedIndex !== this.currentTabIndex()) {
            this.currentTabIndex.set(selectedIndex);
        }
    }

    private getSelectedStickyTabIndex(): number {
        const tabs = this.visibleTabs();
        const selectedIndex = tabs.findIndex((tab) => tab.id === this.selectedStickyTabId());

        return selectedIndex >= 0 ? selectedIndex : Math.min(this.currentTabIndex(), Math.max(tabs.length - 1, 0));
    }

    private syncCurrentTabIndex(index = this.tabGroup?.selectedIndex ?? this.currentTabIndex()): void {
        const maxTabIndex = Math.max(this.visibleTabCount - 1, 0);
        const currentIndex = index ?? 0;

        this.currentTabIndex.set(Math.min(Math.max(currentIndex, 0), maxTabIndex));
    }

    getNumberOfColumns(content: ContainerModel): number {
        return (content.json?.numberOfColumns || 1) > (content.columns?.length || 1)
            ? content.json?.numberOfColumns || 1
            : content.columns?.length || 1;
    }

    /**
     * Serializes column fields
     *
     * @param content container model
     * @returns a list of form field models
     */
    getContainerFields(content: ContainerModel): FormFieldModel[] {
        const serialisedFormFields: FormFieldModel[] = [];
        const maxColumnFieldsSize = this.getMaxColumnFieldSize(content);
        for (let rowIndex = 0; rowIndex < maxColumnFieldsSize; rowIndex++) {
            content?.columns.flatMap((currentColumn) => {
                if (currentColumn?.fields[rowIndex]) {
                    serialisedFormFields.push(currentColumn?.fields[rowIndex]);
                } else {
                    const firstRowElementColSpan = currentColumn?.fields[0]?.colspan;
                    if (!!firstRowElementColSpan && rowIndex > 0) {
                        for (let i = 0; i < firstRowElementColSpan; i++) {
                            serialisedFormFields.push(null);
                        }
                    }
                }
            });
        }

        return serialisedFormFields;
    }

    private getMaxColumnFieldSize(content: ContainerModel): number {
        let maxFieldSize = 0;
        if (content?.columns?.length > 0) {
            maxFieldSize = content?.columns?.reduce((prevColumn, currentColumn) =>
                currentColumn.fields.length > prevColumn?.fields?.length ? currentColumn : prevColumn
            )?.fields?.length;
        }
        return maxFieldSize;
    }

    displayDialogToRemoveRow(field: FormFieldModel, rowIndex: number) {
        this.dialog
            .open(ConfirmDialogComponent, {
                data: {
                    title: 'FORM.FORM_RENDERER.REMOVE_ROW_DIALOG.TITLE',
                    message: 'FORM.FORM_RENDERER.REMOVE_ROW_DIALOG.MESSAGE',
                    yesLabel: 'FORM.FORM_RENDERER.REMOVE_ROW_DIALOG.YES_LABEL',
                    noLabel: 'FORM.FORM_RENDERER.REMOVE_ROW_DIALOG.NO_LABEL'
                },
                minWidth: '500px',
                closeOnNavigation: true
            })
            .beforeClosed()
            .subscribe((shouldRemove) => {
                if (shouldRemove) {
                    field.removeRow(rowIndex);
                    this.cdr.detectChanges();
                }
            });
    }

    getColumnWidth(container: ContainerModel, columns: FormLayoutColumn[], columnIndex: number): string {
        return getFormLayoutColumnWidth(container.field?.numberOfColumns, columns, columnIndex);
    }

    private runMiddlewareServices(): void {
        if (this.middlewareServices && this.middlewareServices.length > 0) {
            const formFields = this.formDefinition.getFormFields();

            formFields.forEach((field) => {
                this.middlewareServices.forEach((middlewareService) => {
                    if (middlewareService.type === field.type) {
                        field = middlewareService.getParsedField(field);
                    }
                });
            });
        }
    }
}
