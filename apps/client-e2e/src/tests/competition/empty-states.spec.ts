import test, { expect } from '@playwright/test';

import { CompetitionPage } from '../../pages';

test.describe('Competition Page', () => {
  test('loads competition data and shows the empty states across its tabs', async ({
    page,
  }) => {
    await page.route('**/competitions/by-id**', (route) =>
      route.fulfill({
        json: {
          country: { name: 'Germany' },
          seasons: [
            { year: 2026, start: '2026-08-28', end: '2027-05-22' },
            { year: 2025, start: '2025-08-22', end: '2026-05-16' },
          ],
        },
      })
    );
    await page.route('**/fixtures/competition-fixtures**', (route) =>
      route.fulfill({ json: [] })
    );
    await page.route('**/standings/standings-by-id**', (route) =>
      route.fulfill({
        json: {
          _id: 'empty-standings',
          league: {
            id: 78,
            name: 'Bundesliga',
            country: 'Germany',
            logo: '',
            flag: null,
            season: 2026,
            standings: [],
          },
          createdAt: '2026-10-02T00:00:00.000Z',
          updatedAt: '2026-10-02T00:00:00.000Z',
        },
      })
    );
    await page.route('**/top-scorers/**', (route) =>
      route.fulfill({
        json: {
          _id: 'empty-scorers',
          parameters: { league: '78', season: '2026' },
          response: [],
          createdAt: '2026-10-02T00:00:00.000Z',
          updatedAt: '2026-10-02T00:00:00.000Z',
        },
      })
    );
    await page.route('**/top-assists/**', (route) =>
      route.fulfill({
        json: {
          _id: 'empty-assists',
          parameters: { league: '78', season: '2026' },
          response: [],
          createdAt: '2026-10-02T00:00:00.000Z',
          updatedAt: '2026-10-02T00:00:00.000Z',
        },
      })
    );

    const competitionPage = new CompetitionPage(page);

    await competitionPage.goto('bundesliga');

    await expect(competitionPage.root).toBeVisible();
    await expect(competitionPage.root.getByText('Deutschland')).toBeVisible();
    await expect(
      competitionPage.root.getByText(/28\.08\.2026\s+–\s+22\.05\.2027/)
    ).toBeVisible();
    await competitionPage.expectTabCount(4);
    await expect(page.getByText('Keine vergangenen Spiele')).toBeVisible();

    await competitionPage.selectTab('Spielplan');
    await expect(page.getByText('Keine anstehenden Spiele')).toBeVisible();

    await competitionPage.selectTab('Tabellen');
    await expect(page.getByText('Keine Tabelle vorhanden')).toBeVisible();

    await competitionPage.selectTab('Spieler-Statistiken');
    await expect(page.getByText('Keine Torschützen vorhanden')).toBeVisible();
    await expect(page.getByText('Keine Vorlagengeber vorhanden')).toBeVisible();
  });
});
