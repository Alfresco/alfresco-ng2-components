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

import { CdkTrapFocus } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { DateAdapter, MAT_DATE_FORMATS } from '@angular/material/core';
import { MatCalendar } from '@angular/material/datepicker';
import { TranslatePipe } from '@ngx-translate/core';
import { DateTimePickerPanelData } from './date-time-picker-panel.interface';

type PickerView = 'calendar' | 'hours' | 'minutes';
type DayPeriod = 'AM' | 'PM';

interface TimeOption {
    label: string;
    value: number;
    enabled: boolean;
}

const HOURS_PER_PERIOD = 12;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const OPTION_COLUMNS = 4;
const LAST_MINUTE_OF_HOUR = 59;
const LAST_SECOND_OF_MINUTE = 59;
const LAST_MILLISECOND_OF_SECOND = 999;

interface OptionMove {
    anchor: 'current' | 'first' | 'last';
    delta: number;
}

const OPTION_MOVES: Record<string, OptionMove> = {
    ArrowLeft: { anchor: 'current', delta: -1 },
    ArrowRight: { anchor: 'current', delta: 1 },
    ArrowUp: { anchor: 'current', delta: -OPTION_COLUMNS },
    ArrowDown: { anchor: 'current', delta: OPTION_COLUMNS },
    Home: { anchor: 'first', delta: 1 },
    End: { anchor: 'last', delta: -1 }
};

const paddedTwoDigits = (value: number): string => String(value).padStart(2, '0');

const numbersFrom = (first: number, count: number, step = 1): number[] =>
    [...Array(Math.ceil(count / step)).keys()].map((index) => first + index * step);

@Component({
    selector: 'adf-signal-date-time-picker-panel',
    templateUrl: './date-time-picker-panel.component.html',
    styleUrl: './date-time-picker-panel.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CdkTrapFocus, MatButtonModule, MatCalendar, TranslatePipe]
})
export class SignalDateTimePickerPanelComponent {
    readonly data = input.required<DateTimePickerPanelData>();
    readonly picked = output<Date>();
    readonly cancelled = output<void>();

    private readonly dateAdapter = inject<DateAdapter<Date>>(DateAdapter);
    private readonly dateFormats = inject(MAT_DATE_FORMATS);
    private readonly startValue = computed(() => this.data().value ?? new Date());

    protected readonly minDate = computed(() => this.data().minDate);
    protected readonly maxDate = computed(() => this.data().maxDate);
    protected readonly twelveHour = computed(() => this.data().twelveHour);
    protected readonly view = signal<PickerView>('calendar');
    protected readonly day = linkedSignal(() => this.startValue());
    protected readonly hour = linkedSignal(() => this.startValue().getHours());
    protected readonly minute = linkedSignal(() => this.startValue().getMinutes());

    protected readonly dayLabel = computed(() => this.dateAdapter.format(this.day(), this.dateFormats.display.dateA11yLabel));
    protected readonly period = computed<DayPeriod>(() => (this.hour() < HOURS_PER_PERIOD ? 'AM' : 'PM'));
    protected readonly hourLabel = computed(() => paddedTwoDigits(this.twelveHour() ? this.hourOnTwelveHourClock(this.hour()) : this.hour()));
    protected readonly minuteLabel = computed(() => paddedTwoDigits(this.minute()));
    protected readonly hourOptions = computed<TimeOption[]>(() => this.createHourOptions());
    protected readonly minuteOptions = computed<TimeOption[]>(() =>
        numbersFrom(0, MINUTES_PER_HOUR, this.data().minuteStep).map((minute) => ({
            label: paddedTwoDigits(minute),
            value: minute,
            enabled: this.isWithinRange(this.momentOf(this.hour(), minute), this.momentOf(this.hour(), minute, true))
        }))
    );
    protected readonly pickedValue = computed(() => this.momentOf(this.hour(), this.minute()));
    protected readonly pickedValueAllowed = computed(() => this.isWithinRange(this.pickedValue(), this.pickedValue()));

    protected pickDay(pickedDay: Date | null): void {
        if (pickedDay) {
            this.day.set(pickedDay);
            this.view.set('hours');
        }
    }

    protected tabStopOf(options: TimeOption[], selectedValue: number): number | undefined {
        const selectedOption = options.find((option) => option.value === selectedValue && option.enabled);
        return (selectedOption ?? options.find((option) => option.enabled))?.value;
    }

    protected moveFocusInOptions(event: KeyboardEvent): void {
        const move = OPTION_MOVES[event.key];
        if (!move) {
            return;
        }
        event.preventDefault();
        const buttons = Array.from((event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('button'));
        const lastIndex = buttons.length - 1;
        const anchorIndexes = { current: buttons.findIndex((button) => button === document.activeElement), first: 0, last: lastIndex };
        const direction = Math.sign(move.delta);
        let target = anchorIndexes[move.anchor] + (move.anchor === 'current' ? move.delta : 0);
        while (target >= 0 && target <= lastIndex && buttons[target].disabled) {
            target += direction;
        }
        if (target >= 0 && target <= lastIndex) {
            buttons[target].focus();
        }
    }

    protected pickHour(hour: number): void {
        this.hour.set(hour);
        this.view.set('minutes');
    }

    protected pickMinute(minute: number): void {
        this.minute.set(minute);
    }

    protected pickPeriod(period: DayPeriod): void {
        const hourInPeriod = this.hour() % HOURS_PER_PERIOD;
        this.hour.set(period === 'PM' ? hourInPeriod + HOURS_PER_PERIOD : hourInPeriod);
    }

    protected apply(): void {
        this.picked.emit(this.pickedValue());
    }

    protected cancel(): void {
        this.cancelled.emit();
    }

    private createHourOptions(): TimeOption[] {
        if (!this.twelveHour()) {
            return numbersFrom(0, HOURS_PER_DAY).map((hour) => this.createHourOption(paddedTwoDigits(hour), hour));
        }
        const periodStart = this.period() === 'PM' ? HOURS_PER_PERIOD : 0;
        return numbersFrom(1, HOURS_PER_PERIOD).map((clockHour) =>
            this.createHourOption(String(clockHour), periodStart + (clockHour % HOURS_PER_PERIOD))
        );
    }

    private createHourOption(label: string, hour: number): TimeOption {
        const firstMinute = this.momentOf(hour, 0);
        const lastMinute = this.momentOf(hour, LAST_MINUTE_OF_HOUR, true);
        return { label, value: hour, enabled: this.isWithinRange(firstMinute, lastMinute) };
    }

    private momentOf(hour: number, minute: number, endOfMinute = false): Date {
        const moment = new Date(this.day());
        moment.setHours(hour, minute, endOfMinute ? LAST_SECOND_OF_MINUTE : 0, endOfMinute ? LAST_MILLISECOND_OF_SECOND : 0);
        return moment;
    }

    private isWithinRange(earliestMoment: Date, latestMoment: Date): boolean {
        const { minDate, maxDate } = this.data();
        return (!minDate || latestMoment >= minDate) && (!maxDate || earliestMoment <= maxDate);
    }

    private hourOnTwelveHourClock(hour: number): number {
        return hour % HOURS_PER_PERIOD || HOURS_PER_PERIOD;
    }
}
