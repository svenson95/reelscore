import {
  expect,
  type Locator,
  type Page,
  type Request,
} from '@playwright/test';

import { formatDateToYearMonthDay } from '@reelscore-sdk/helpers';
import type { FixturesWeekData } from '@reelscore-sdk/models';

export class OverviewPage {
  readonly root: Locator;
  private readonly activeContent: Locator;
  readonly selectedDate: Locator;
  readonly fixtureItems: Locator;
  readonly refreshTimer: Locator;

  readonly fixturesTitle: Locator;
  readonly fixturesLoading: Locator;
  readonly standingsLoading: Locator;
  readonly nextDayButton: Locator;

  constructor(private readonly page: Page) {
    this.root = page.getByTestId('overview-page');
    this.activeContent = this.root.locator(
      '.tab-content:visible:not(.slide-out)'
    );
    this.selectedDate = page.getByTestId('selected-date');
    this.fixtureItems = this.activeContent.getByTestId('fixture-list-item');
    this.refreshTimer = page.getByTestId('refresh-timer');

    this.fixturesTitle = this.activeContent.getByTestId('fixtures-title');
    this.fixturesLoading = this.activeContent.getByTestId('fixtures-loading');
    this.standingsLoading = this.activeContent.getByTestId('standings-loading');
    this.nextDayButton = page.getByTestId('week-toggle-next-btn');
  }

  async goto(date: string): Promise<void> {
    await this.page.goto(`/${date}`);
  }

  async expectLoaded(): Promise<void> {
    await expect(this.root).toBeVisible();
    await expect(this.fixtureItems.first()).toBeVisible();
  }

  async selectDate(day: number): Promise<void> {
    await this.selectedDate.click();

    const calendar = this.page.getByRole('dialog', { name: 'Datum auswählen' });

    await expect(calendar).toBeVisible();

    await calendar
      .locator('button[data-date]')
      .filter({ hasText: new RegExp(String.raw`^\s*${day}\s*$`) })
      .click();
  }

  async expectWeekLoading(): Promise<void> {
    await expect(this.fixturesLoading).toBeVisible();
    await expect(this.standingsLoading).toBeVisible();
  }

  async expectRefreshTimerRunning(): Promise<void> {
    await expect(this.refreshTimer).toHaveClass(/\bis-active\b/);
  }

  async expectRefreshTimerStopped(): Promise<void> {
    await expect(this.refreshTimer).not.toHaveClass(/\bis-active\b/);
    await expect(this.refreshTimer).toHaveClass(/\bis-reset\b/);
  }

  async getRefreshTimerValue(): Promise<number> {
    const value = await this.refreshTimer.getAttribute('data-timer');

    if (value === null) {
      throw new Error('Refresh timer value is missing');
    }

    const timer = Number(value);

    if (Number.isNaN(timer)) {
      throw new TypeError(`Invalid refresh timer value: "${value}"`);
    }

    return timer;
  }

  async mockSelectedDayAsPlaying(date: string): Promise<void> {
    await this.page.route('**/fixtures/by-date**', async (route) => {
      const response = await route.fetch();
      const weekFixtures = (await response.json()) as FixturesWeekData;

      const fixture = weekFixtures
        .flat()
        .find((f) => formatDateToYearMonthDay(f.fixture.date) === date);

      if (!fixture) {
        await route.fulfill({ response });
        return;
      }

      fixture.fixture.status = {
        ...fixture.fixture.status,
        short: '2H',
      };

      await route.fulfill({
        response,
        json: weekFixtures,
      });
    });
  }

  getFirstFixture(): Locator {
    return this.fixtureItems.first();
  }

  getFixturesRequestListener(
    listener: (request: Request) => void
  ): (request: Request) => void {
    return (request) => {
      if (request.url().includes('/fixtures/by-date')) {
        listener(request);
      }
    };
  }
}
