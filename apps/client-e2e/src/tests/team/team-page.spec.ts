import { expect, test } from '@playwright/test';

import { EXAMPLE_FIXTURE } from '@testing/client';

test('opens the team page from a match and switches from results to the schedule', async ({
  page,
}) => {
  const { away } = EXAMPLE_FIXTURE.teams;

  const results = Array.from({ length: 11 }, (_, index) => ({
    ...EXAMPLE_FIXTURE,
    fixture: {
      ...EXAMPLE_FIXTURE.fixture,
      id: Number(EXAMPLE_FIXTURE.fixture.id) + index,
    },
  }));

  const previousSeasonResult = {
    ...EXAMPLE_FIXTURE,
    fixture: {
      ...EXAMPLE_FIXTURE.fixture,
      id: Number(EXAMPLE_FIXTURE.fixture.id) + results.length,
    },
    league: {
      ...EXAMPLE_FIXTURE.league,
      season: EXAMPLE_FIXTURE.league.season - 1,
    },
  };

  await page.route('http://localhost:3333/**', (route) =>
    route.fulfill({ json: [] })
  );
  await page.route('**/fixtures/by-id**', (route) =>
    route.fulfill({ json: { data: EXAMPLE_FIXTURE, highlights: [] } })
  );
  await page.route('**/teams/by-id**', (route) => {
    const params = new URL(route.request().url()).searchParams;
    expect(params.get('team')).toBe(String(away.id));
    return route.fulfill({
      json: {
        team: { ...away, country: 'England', founded: 1886 },
        venue: { name: 'Emirates Stadium', capacity: 60704 },
      },
    });
  });
  await page.route('**/fixtures/by-team**', (route) => {
    const params = new URL(route.request().url()).searchParams;
    expect(params.get('team')).toBe(String(away.id));
    return route.fulfill({
      json:
        params.get('type') === 'last' ? [...results, previousSeasonResult] : [],
    });
  });

  await page.goto('/2026-05-30/champions-league/1544371');
  await page
    .locator('rs-match-info-team')
    .getByRole('link', { name: 'Arsenal' })
    .click();

  await expect(page).toHaveURL(new RegExp(`/team/${away.id}$`));
  const teamPage = page.getByTestId('team-page');
  await expect(
    teamPage.getByRole('heading', { name: 'Arsenal' })
  ).toBeVisible();
  await expect(teamPage.getByText('England')).toBeVisible();
  await expect(teamPage.locator('.team-country img')).toBeVisible();
  await expect(teamPage.getByText('Emirates Stadium (60.704)')).toBeVisible();
  await expect(teamPage.getByText('Gegründet 1886')).toBeVisible();
  await expect(teamPage.locator('rs-fixture-group')).toContainText(
    EXAMPLE_FIXTURE.league.name
  );
  const resultRows = teamPage.locator('rs-fixture-list-item:visible');
  await expect(resultRows).toHaveCount(5);
  await expect(teamPage.locator('.group-date-label').first()).toHaveText(
    'Finale'
  );
  await expect(teamPage.locator('.match-date').first()).toHaveText('30.05');

  const showMore = teamPage.getByRole('button', {
    name: 'Mehr anzeigen',
  });
  await showMore.click();
  await expect(resultRows).toHaveCount(10);
  await showMore.click();
  await expect(resultRows).toHaveCount(11);
  await teamPage.getByRole('button', { name: 'Einklappen' }).click();
  await expect(resultRows).toHaveCount(5);

  await teamPage.getByRole('button', { name: 'Spielplan' }).click();
  await expect(teamPage.getByText('Keine anstehenden Spiele')).toBeVisible();

  await teamPage.getByRole('button', { name: 'Ergebnisse' }).click();
  await expect(resultRows).toHaveCount(5);
});
