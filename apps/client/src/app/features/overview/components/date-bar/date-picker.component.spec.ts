import { InteractivityChecker } from '@angular/cdk/a11y';
import { OverlayContainer } from '@angular/cdk/overlay';
import { TestBed } from '@angular/core/testing';

import { DatePickerComponent } from './date-picker.component';

describe('DatePickerComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DatePickerComponent],
    }).compileComponents();
    // JSDOM does not calculate the layout that CDK uses to determine visibility.
    jest
      .spyOn(TestBed.inject(InteractivityChecker), 'isVisible')
      .mockReturnValue(true);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function createComponent(date = '2026-08-10', loading = false) {
    const fixture = TestBed.createComponent(DatePickerComponent);

    fixture.componentRef.setInput('selectedDay', date);
    fixture.componentRef.setInput('isLoading', loading);
    fixture.detectChanges();

    return fixture;
  }

  function getOverlayElement<E extends HTMLElement>(selector: string): E {
    const container = TestBed.inject(OverlayContainer).getContainerElement();
    const element = container.querySelector<E>(selector);

    if (!element) throw new Error('Calendar element not found: ' + selector);

    return element;
  }

  function getTrigger(
    fixture: ReturnType<typeof createComponent>
  ): HTMLButtonElement {
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-haspopup="dialog"]'
    );

    return trigger;
  }

  function openCalendar(fixture: ReturnType<typeof createComponent>): void {
    const trigger = getTrigger(fixture);
    trigger.focus();
    trigger.click();
    fixture.detectChanges();
  }

  function pressCalendarKey(
    fixture: ReturnType<typeof createComponent>,
    key: string,
    shiftKey = false
  ): void {
    const day = getOverlayElement('button[data-date][tabindex="0"]');
    day.dispatchEvent(
      new KeyboardEvent('keydown', { key, shiftKey, bubbles: true })
    );
    fixture.detectChanges();
  }

  it('displays the selected date and keeps the trigger disabled while loading', () => {
    const fixture = createComponent('2026-08-10', true);
    const selectedDate: HTMLElement = fixture.nativeElement.querySelector(
      '[data-testid="selected-date"]'
    );
    expect(selectedDate.textContent?.trim()).toBe('10.08.26');
    expect(getTrigger(fixture).disabled).toBe(true);
  });

  it('emits the selected Berlin date and closes the calendar', () => {
    const fixture = createComponent();
    const emitSpy = jest.spyOn(fixture.componentInstance.dateSelected, 'emit');

    openCalendar(fixture);
    getOverlayElement<HTMLButtonElement>(
      'button[data-date="2026-08-15"]'
    ).click();
    fixture.detectChanges();

    expect(emitSpy).toHaveBeenCalledWith('2026-08-15');
    const overlay = TestBed.inject(OverlayContainer).getContainerElement();
    expect(overlay.querySelector('dialog')).toBeNull();
  });

  it('only renders weeks that contain days in the selected month', () => {
    const fixture = createComponent('2027-02-10');

    openCalendar(fixture);
    const grid = getOverlayElement('table[role="grid"]');
    const monthSelect = getOverlayElement<HTMLSelectElement>(
      'select[name="month"]'
    );

    expect(grid.querySelectorAll('tbody tr')).toHaveLength(4);
    expect(grid.querySelectorAll('tbody button[data-date]')).toHaveLength(28);

    monthSelect.value = '4';
    monthSelect.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    expect(grid.querySelectorAll('tbody tr')).toHaveLength(6);
    expect(grid.querySelectorAll('tbody button[data-date]')).toHaveLength(31);
  });

  it('moves across the year boundary with the month arrows', () => {
    const fixture = createComponent('2025-12-10');

    openCalendar(fixture);
    getOverlayElement<HTMLButtonElement>(
      'button[aria-label="Nächster Monat"]'
    ).click();
    fixture.detectChanges();

    expect(
      getOverlayElement<HTMLSelectElement>('select[name="month"]').value
    ).toBe('0');
    expect(
      getOverlayElement<HTMLSelectElement>('select[name="year"]').value
    ).toBe('2026');
    expect(
      getOverlayElement('button[data-date="2026-01-10"]').getAttribute(
        'tabindex'
      )
    ).toBe('0');
  });

  it('keeps the month when changing year with a native select', () => {
    const fixture = createComponent();
    const emitSpy = jest.spyOn(fixture.componentInstance.dateSelected, 'emit');

    openCalendar(fixture);
    const year = getOverlayElement<HTMLSelectElement>('select[name="year"]');
    year.value = '2025';
    year.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(
      getOverlayElement<HTMLSelectElement>('select[name="month"]').value
    ).toBe('7');
    expect(getOverlayElement('button[data-date="2025-08-10"]')).toBeTruthy();
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('disables days and navigation beyond the supported range', () => {
    const fixture = createComponent('2023-08-11');

    openCalendar(fixture);

    expect(
      getOverlayElement<HTMLButtonElement>('button[data-date="2023-08-10"]')
        .disabled
    ).toBe(true);
    expect(
      getOverlayElement<HTMLButtonElement>(
        'button[aria-label="Vorheriger Monat"]'
      ).disabled
    ).toBe(true);
    expect(
      getOverlayElement<HTMLButtonElement>(
        'button[aria-label="Vorheriges Jahr"]'
      ).disabled
    ).toBe(true);
    expect(
      getOverlayElement<HTMLSelectElement>('select[name="month"]').options[0]
        .disabled
    ).toBe(true);
  });

  it('uses the last day of a shorter month and navigates with the year arrows', () => {
    const fixture = createComponent('2024-01-31');

    openCalendar(fixture);
    const month = getOverlayElement<HTMLSelectElement>('select[name="month"]');
    month.value = '1';
    month.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(getOverlayElement('button[data-date="2024-02-29"]').tabIndex).toBe(
      0
    );

    getOverlayElement<HTMLButtonElement>(
      'button[aria-label="Nächstes Jahr"]'
    ).click();
    fixture.detectChanges();

    expect(getOverlayElement('button[data-date="2025-02-28"]').tabIndex).toBe(
      0
    );
  });

  it('moves focus by day, month, and year without changing the selected date', () => {
    const fixture = createComponent('2026-03-01');
    const emitSpy = jest.spyOn(fixture.componentInstance.dateSelected, 'emit');

    openCalendar(fixture);
    expect(document.activeElement).toBe(
      getOverlayElement('button[data-date="2026-03-01"]')
    );

    pressCalendarKey(fixture, 'ArrowLeft');
    expect(document.activeElement).toBe(
      getOverlayElement('button[data-date="2026-02-28"]')
    );

    pressCalendarKey(fixture, 'PageDown');
    expect(document.activeElement).toBe(
      getOverlayElement('button[data-date="2026-03-28"]')
    );

    pressCalendarKey(fixture, 'PageUp', true);
    expect(document.activeElement).toBe(
      getOverlayElement('button[data-date="2025-03-28"]')
    );
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('limits navigation to the end of the next calendar year', () => {
    jest.useFakeTimers({ now: new Date('2026-12-31T22:59:59Z') });
    const fixture = createComponent('2028-01-01');

    openCalendar(fixture);

    expect(
      getOverlayElement<HTMLButtonElement>(
        'button[aria-label="Nächster Monat"]'
      ).disabled
    ).toBe(true);
    expect(
      getOverlayElement<HTMLButtonElement>('button[aria-label="Nächstes Jahr"]')
        .disabled
    ).toBe(true);
    pressCalendarKey(fixture, 'ArrowRight');

    expect(document.activeElement).toBe(
      getOverlayElement('button[data-date="2027-12-31"]')
    );
  });

  it('extends the year options when reopened after midnight in Berlin', () => {
    jest.useFakeTimers({ now: new Date('2026-12-31T22:59:59Z') });
    const fixture = createComponent('2027-01-01');

    openCalendar(fixture);
    expect(
      getOverlayElement('select[name="year"]').querySelector(
        'option[value="2028"]'
      )
    ).toBeNull();
    pressCalendarKey(fixture, 'Escape');

    jest.setSystemTime(new Date('2026-12-31T23:00:00Z'));
    openCalendar(fixture);

    expect(
      getOverlayElement('select[name="year"] option[value="2028"]')
    ).toBeTruthy();
    expect(
      getOverlayElement('button[data-date="2027-01-01"]').getAttribute(
        'aria-current'
      )
    ).toBe('date');
  });

  it.each(['Escape', 'backdrop'])(
    'closes via %s and restores focus',
    (action) => {
      const fixture = createComponent();
      const trigger = getTrigger(fixture);

      openCalendar(fixture);
      if (action === 'Escape') {
        pressCalendarKey(fixture, 'Escape');
      } else {
        getOverlayElement('.cdk-overlay-backdrop').click();
        fixture.detectChanges();
      }

      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(trigger);
    }
  );
});
