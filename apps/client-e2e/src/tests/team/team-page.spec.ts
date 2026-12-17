import { expect, test } from '@playwright/test';

import { EXAMPLE_FIXTURE } from '@testing/client';

test('opens the team page from a match and switches from results to the schedule', async ({
  page,
}) => {
  const { away } = EXAMPLE_FIXTURE.teams;

  await page.route('http://localhost:3333/**', (route) =>
    route.fulfill({ json: [] })
  );
  await page.route('**/fixtures/by-id**', (route) =>
    route.fulfill({ json: { data: EXAMPLE_FIXTURE, highlights: [] } })
  );
  await page.route('**/fixtures/by-team**', (route) => {
    const params = new URL(route.request().url()).searchParams;
    expect(params.get('team')).toBe(String(away.id));
    return route.fulfill({
      json: params.get('type') === 'last' ? [EXAMPLE_FIXTURE] : [],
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
  await expect(teamPage.locator('rs-fixture-list-item')).toBeVisible();

  await teamPage.getByRole('button', { name: 'Spielplan' }).click();
  await expect(teamPage.getByText('Keine anstehenden Spiele')).toBeVisible();

  await teamPage.getByRole('button', { name: 'Ergebnisse' }).click();
  await expect(teamPage.locator('rs-fixture-list-item')).toBeVisible();
});
