import { CdkTrapFocus } from '@angular/cdk/a11y';
import type { ConnectedPosition } from '@angular/cdk/overlay';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { DatePipe } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import type { DateString } from '@reelscore-sdk/helpers';
import { getTodayDateString } from '@reelscore-sdk/helpers';

const MIN_DATE = new Date(Date.UTC(2023, 7, 11));

const MONTH_NAMES = new Intl.DateTimeFormat('de-DE', {
  month: 'long',
  timeZone: 'UTC',
});

const DAY_LABELS = new Intl.DateTimeFormat('de-DE', {
  dateStyle: 'full',
  timeZone: 'UTC',
});

const OVERLAY_POSITIONS: ConnectedPosition[] = [
  {
    originX: 'start',
    originY: 'bottom',
    overlayX: 'start',
    overlayY: 'top',
    offsetY: 6,
  },
  {
    originX: 'start',
    originY: 'top',
    overlayX: 'start',
    overlayY: 'bottom',
    offsetY: -6,
  },
];

function weekdayFromMonday(date: Date): number {
  return (date.getUTCDay() + 6) % 7;
}

@Component({
  selector: 'rs-date-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    CdkOverlayOrigin,
    CdkConnectedOverlay,
    CdkTrapFocus,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './date-picker.component.html',
  styleUrl: './date-picker.component.scss',
})
export class DatePickerComponent {
  private readonly injector = inject(Injector);
  private readonly trigger = viewChild<unknown, ElementRef<HTMLButtonElement>>(
    'trigger',
    { read: ElementRef }
  );
  private readonly calendarPanel = viewChild<ElementRef<HTMLElement>>('panel');

  readonly selectedDay = input.required<DateString>();
  readonly isLoading = input.required<boolean>();
  readonly dateSelected = output<DateString>();

  protected readonly isOpen = signal(false);
  protected readonly today = signal(getTodayDateString());
  protected readonly overlayPositions = OVERLAY_POSITIONS;
  protected readonly weekdays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  private readonly maxDate = computed(() => {
    // Include next year's fixtures even before the Berlin calendar rolls over.
    const berlinYear = Number(this.today().slice(0, 4));

    return new Date(Date.UTC(berlinYear + 1, 11, 31));
  });
  private readonly activeDate = signal(MIN_DATE);
  protected readonly activeDay = computed(() =>
    this.activeDate().toISOString().slice(0, 10)
  );
  protected readonly month = computed(() => this.activeDate().getUTCMonth());
  protected readonly year = computed(() => this.activeDate().getUTCFullYear());
  protected readonly selectedDate = computed(
    () => new Date(this.selectedDay() + 'T00:00:00Z')
  );

  protected readonly years = computed(() => {
    const firstYear = MIN_DATE.getUTCFullYear();
    const lastYear = this.maxDate().getUTCFullYear();

    return Array.from(
      { length: lastYear - firstYear + 1 },
      (_, index) => firstYear + index
    );
  });

  protected readonly months = computed(() =>
    Array.from({ length: 12 }, (_, index) => ({
      index,
      label: MONTH_NAMES.format(new Date(Date.UTC(this.year(), index, 1))),
      available: this.isMonthAvailable(this.year(), index),
    }))
  );

  protected readonly monthLabel = computed(() =>
    MONTH_NAMES.format(this.activeDate())
  );

  protected readonly navigation = computed(() => ({
    previousMonth: this.isMonthAvailable(this.year(), this.month() - 1),
    nextMonth: this.isMonthAvailable(this.year(), this.month() + 1),
    previousYear: this.year() > MIN_DATE.getUTCFullYear(),
    nextYear: this.year() < this.maxDate().getUTCFullYear(),
  }));

  protected readonly weeks = computed(() => {
    const year = this.year();
    const month = this.month();
    const maxDate = this.maxDate();
    const firstWeekday = weekdayFromMonday(new Date(Date.UTC(year, month, 1)));
    const dayCount = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const weekCount = Math.ceil((firstWeekday + dayCount) / 7);

    return Array.from({ length: weekCount }, (_, weekIndex) =>
      Array.from({ length: 7 }, (_, weekdayIndex) => {
        const number = weekIndex * 7 + weekdayIndex - firstWeekday + 1;
        if (number < 1 || number > dayCount) return null;

        const date = new Date(Date.UTC(year, month, number));

        return {
          number,
          value: date.toISOString().slice(0, 10),
          label: DAY_LABELS.format(date),
          available: date >= MIN_DATE && date <= maxDate,
        };
      })
    );
  });

  protected openCalendar(): void {
    if (this.isLoading() || this.isOpen()) return;

    this.today.set(getTodayDateString());
    this.activeDate.set(this.clampDate(this.selectedDate()));
    this.isOpen.set(true);
  }

  protected closeCalendar(): void {
    if (!this.isOpen()) return;

    this.isOpen.set(false);
    this.trigger()?.nativeElement.focus();
  }

  protected selectMonth(value: string): void {
    this.moveToMonth(this.year(), Number(value));
  }

  protected selectYear(value: string): void {
    this.moveToMonth(Number(value), this.month());
  }

  protected stepMonth(amount: number): void {
    this.moveToMonth(this.year(), this.month() + amount);
  }

  protected stepYear(amount: number): void {
    this.moveToMonth(this.year() + amount, this.month());
  }

  protected selectDay(day: DateString): void {
    this.closeCalendar();
    this.dateSelected.emit(day);
  }

  protected handleOverlayKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;

    event.preventDefault();
    this.closeCalendar();
  }

  protected handleGridKeydown(event: KeyboardEvent): void {
    const active = this.activeDate();
    const offsets: Record<string, number | undefined> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -weekdayFromMonday(active),
      End: 6 - weekdayFromMonday(active),
    };
    const offset = offsets[event.key];

    if (offset !== undefined) {
      const day = new Date(
        Date.UTC(this.year(), this.month(), active.getUTCDate() + offset)
      );
      this.activeDate.set(this.clampDate(day));
    } else if (event.key === 'PageUp' || event.key === 'PageDown') {
      const direction = event.key === 'PageUp' ? -1 : 1;

      if (event.shiftKey) {
        this.stepYear(direction);
      } else {
        this.stepMonth(direction);
      }
    } else {
      return;
    }

    event.preventDefault();
    afterNextRender(
      () => {
        this.calendarPanel()
          ?.nativeElement.querySelector<HTMLButtonElement>(
            'button[data-date="' + this.activeDay() + '"]'
          )
          ?.focus();
      },
      { injector: this.injector }
    );
  }

  private clampDate(date: Date): Date {
    const maxDate = this.maxDate();
    if (date < MIN_DATE) return MIN_DATE;
    if (date > maxDate) return maxDate;
    return date;
  }

  private isMonthAvailable(year: number, month: number): boolean {
    const firstDay = new Date(Date.UTC(year, month, 1));
    const lastDay = new Date(Date.UTC(year, month + 1, 0));

    return firstDay <= this.maxDate() && lastDay >= MIN_DATE;
  }

  private moveToMonth(year: number, month: number): void {
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const day = Math.min(this.activeDate().getUTCDate(), lastDay);

    this.activeDate.set(this.clampDate(new Date(Date.UTC(year, month, day))));
  }
}
