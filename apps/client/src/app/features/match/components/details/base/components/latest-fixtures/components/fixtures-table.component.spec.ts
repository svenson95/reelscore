import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import {
  EXAMPLE_FIXTURE,
  readElementText,
  renderComponent,
} from '@testing/client';

import { MatchFixturesTableComponent } from './fixtures-table.component';

describe('MatchFixturesTableComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MatchFixturesTableComponent],
      providers: [provideRouter([])],
    });
  });

  it('rounds the first fixture at the top only when its team header is hidden', () => {
    const componentFixture = renderComponent(MatchFixturesTableComponent, {
      fixtures: [EXAMPLE_FIXTURE],
      team: EXAMPLE_FIXTURE.teams.home,
      side: 'home',
      showTeamHeader: false,
    });
    const firstFixture =
      componentFixture.nativeElement.querySelector('.fixture-link');

    expect(
      firstFixture.classList.contains('first-fixture-without-team-header')
    ).toBe(true);

    componentFixture.componentRef.setInput('showTeamHeader', true);
    componentFixture.detectChanges();

    expect(
      firstFixture.classList.contains('first-fixture-without-team-header')
    ).toBe(false);
  });

  it('renders match links, marks the related team and distinguishes wins from losses', () => {
    const fixtureWithPerformances = {
      ...EXAMPLE_FIXTURE,
      evaluations: {
        home: { performance: 'LOW' as const, analyses: [] },
        away: { performance: 'HIGH' as const, analyses: [] },
      },
    };

    const componentFixture = renderComponent(MatchFixturesTableComponent, {
      fixtures: [fixtureWithPerformances],
      team: EXAMPLE_FIXTURE.teams.home,
      side: 'home',
    });
    const link = componentFixture.nativeElement.querySelector('.fixture-link');

    expect(
      componentFixture.nativeElement
        .querySelector('.team-header a')
        .getAttribute('href')
    ).toBe(`/team/${EXAMPLE_FIXTURE.teams.home.id}`);
    expect(link.getAttribute('href')).toContain(
      String(EXAMPLE_FIXTURE.fixture.id)
    );
    expect(link.classList.contains('is-winner')).toBe(true);
    expect(
      componentFixture.nativeElement.querySelector('.competition').textContent
    ).toContain(EXAMPLE_FIXTURE.league.name);
    expect(
      componentFixture.nativeElement.querySelector('.competition').textContent
    ).toContain('·');
    expect(
      componentFixture.nativeElement.querySelectorAll('.evaluation-value')
    ).toHaveLength(2);
    expect(
      componentFixture.nativeElement.querySelector('.low').textContent
    ).toContain('S');
    expect(
      componentFixture.nativeElement.querySelector('.home .is-related')
    ).not.toBeNull();
    expect(
      componentFixture.nativeElement.querySelector(
        '.evaluation-value.not-relevant'
      )
    ).not.toBeNull();

    componentFixture.componentRef.setInput('team', EXAMPLE_FIXTURE.teams.away);
    componentFixture.componentRef.setInput('side', 'away');
    componentFixture.detectChanges();

    expect(
      componentFixture.nativeElement
        .querySelector('.team-header a')
        .getAttribute('href')
    ).toBe(`/team/${EXAMPLE_FIXTURE.teams.away.id}`);
    expect(link.classList.contains('is-loser')).toBe(true);
    expect(link.classList.contains('is-winner')).toBe(false);
    expect(
      componentFixture.nativeElement.querySelector('.high').textContent
    ).toContain('G');
    expect(
      componentFixture.nativeElement.querySelector('.home .is-related')
    ).toBeNull();

    componentFixture.componentRef.setInput('fixtures', [EXAMPLE_FIXTURE]);
    componentFixture.detectChanges();

    const missingValues = componentFixture.nativeElement.querySelectorAll(
      '.evaluation-value.unknown'
    );
    expect(missingValues).toHaveLength(2);
    expect(
      Array.from(missingValues, (element: Element) =>
        element.textContent?.trim()
      )
    ).toEqual(['-', '-']);

    componentFixture.componentRef.setInput('fixtures', []);
    componentFixture.detectChanges();

    expect(
      componentFixture.nativeElement.querySelector('.fixture-link')
    ).toBeNull();
    expect(readElementText(componentFixture.nativeElement)).toContain(
      'Keine Spiele gefunden'
    );
  });

  it('keeps both performance icons fully opaque when deemphasis is disabled', () => {
    const componentFixture = renderComponent(MatchFixturesTableComponent, {
      fixtures: [EXAMPLE_FIXTURE],
      team: EXAMPLE_FIXTURE.teams.home,
      side: 'home',
      dimUnrelatedPerformanceIcons: false,
    });

    expect(
      componentFixture.nativeElement.querySelectorAll(
        '.evaluation-value.not-relevant'
      )
    ).toHaveLength(0);
  });

  it.each([
    ['MIDDLE', 'M', 'middle', 'Mittelmäßig gespielt'],
    ['MATCH_NOT_STARTED', '?', 'unknown', 'Spiel noch nicht gestartet'],
    ['MATCH_POSTPONED', '-', 'unknown', 'Spiel verschoben'],
  ] as const)(
    'shows the %s performance symbol and accessible label',
    (performance, symbol, className, label) => {
      const fixtureWithPerformance = {
        ...EXAMPLE_FIXTURE,
        evaluations: {
          home: { performance, analyses: [] },
          away: { performance, analyses: [] },
        },
      };

      const componentFixture = renderComponent(MatchFixturesTableComponent, {
        fixtures: [fixtureWithPerformance],
        team: EXAMPLE_FIXTURE.teams.home,
        side: 'home',
      });
      const values =
        componentFixture.nativeElement.querySelectorAll('.evaluation-value');

      expect(values).toHaveLength(2);
      expect(values[0].textContent.trim()).toBe(symbol);
      expect(values[0].classList.contains(className)).toBe(true);
      expect(values[0].getAttribute('aria-label')).toContain(label);
    }
  );

  it.each([
    ['NS', '?', 'Spiel noch nicht gestartet'],
    ['TBD', '?', 'Spiel noch nicht gestartet'],
    ['PST', '-', 'Spiel verschoben'],
  ] as const)(
    'shows the status icon for a fixture with status %s and no evaluation',
    (status, symbol, label) => {
      const fixtureWithStatus = {
        ...EXAMPLE_FIXTURE,
        fixture: {
          ...EXAMPLE_FIXTURE.fixture,
          status: { ...EXAMPLE_FIXTURE.fixture.status, short: status },
        },
      };

      const componentFixture = renderComponent(MatchFixturesTableComponent, {
        fixtures: [fixtureWithStatus],
        team: EXAMPLE_FIXTURE.teams.home,
        side: 'home',
      });
      const values =
        componentFixture.nativeElement.querySelectorAll('.evaluation-value');

      expect(values).toHaveLength(2);
      expect(values[0].textContent.trim()).toBe(symbol);
      expect(values[0].getAttribute('aria-label')).toContain(label);
    }
  );
});
