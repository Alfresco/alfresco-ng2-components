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

import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAuthModule, NoopTranslateModule } from '@alfresco/adf-core';
import { firstValueFrom } from 'rxjs';
import { UploadBase } from './upload-base';
import { UploadService } from '../../../common/services/upload.service';

@Component({
    selector: 'adf-upload-on-push-test',
    template: '{{ uploadCount }}',
    changeDetection: ChangeDetectionStrategy.OnPush
})
class OnPushUploadTestComponent extends UploadBase {
    uploadCount = 0;
}

const file = { name: 'bigFile.png', size: 1000 } as File;

describe('UploadBase without zone.js change detection', () => {
    let fixture: ComponentFixture<OnPushUploadTestComponent>;
    let component: OnPushUploadTestComponent;
    let addToQueueSpy: jasmine.Spy;
    let uploadFilesInTheQueueSpy: jasmine.Spy;

    beforeEach(async () => {
        TestBed.configureTestingModule({
            imports: [NoopAuthModule, NoopTranslateModule, OnPushUploadTestComponent],
            providers: [provideZonelessChangeDetection()]
        });

        const uploadService = TestBed.inject(UploadService);
        addToQueueSpy = spyOn(uploadService, 'addToQueue').and.stub();
        uploadFilesInTheQueueSpy = spyOn(uploadService, 'uploadFilesInTheQueue').and.stub();

        fixture = TestBed.createComponent(OnPushUploadTestComponent);
        component = fixture.componentInstance;
        await fixture.whenStable();
    });

    it('should queue and start the upload when files are uploaded', async () => {
        component.uploadFiles([file]);
        await fixture.whenStable();

        expect(addToQueueSpy).toHaveBeenCalled();
        expect(uploadFilesInTheQueueSpy).toHaveBeenCalled();
    });

    it('should refresh an OnPush view without manual change detection when files are uploaded', async () => {
        const uploadStarted = firstValueFrom(component.beginUpload).then(() => component.uploadCount++);

        component.uploadFiles([file]);
        await uploadStarted;
        await fixture.whenStable();

        expect(fixture.nativeElement.textContent).toBe('1');
    });
});
