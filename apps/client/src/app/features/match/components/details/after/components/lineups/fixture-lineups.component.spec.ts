import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { of, Subject } from 'rxjs';

import type { LineupDTO, MatchLineupsResult } from '@reelscore-sdk/models';

import { HttpFixtureLineupsService } from '../../../../../data-access';
import { FixtureLineupsStore } from '../../../../../state';

import { FixtureLineupsComponent } from './fixture-lineups.component';

describe('FixtureLineupsComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('shows an empty state and an initial loading error', () => {
    const requests: Subject<MatchLineupsResult>[] = [];
    TestBed.configureTestingModule({
      providers: [
        FixtureLineupsStore,
        {
          provide: HttpFixtureLineupsService,
          useValue: {
            getLineups: () => {
              const request = new Subject<MatchLineupsResult>();
              requests.push(request);
              return request;
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(FixtureLineupsComponent);
    const store = TestBed.inject(FixtureLineupsStore);
    store.loadLineups(1);
    fixture.detectChanges();
    requests[0].next({ lineups: [], playerStatistics: [] });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Keine Aufstellungen verfügbar'
    );

    store.loadLineups(2);
    fixture.detectChanges();
    requests[1].error(new Error('Unavailable'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Fehler beim Laden der Aufstellungen'
    );
  });

  function lineup(id: number, grids: (string | null)[]): LineupDTO {
    return {
      team: { id, name: `Team ${id}`, logo: null, colors: null },
      formation: null,
      coach: { id: null, name: null, photo: null },
      startXI: grids.map((grid, index) => ({
        player: {
          id: index + 1,
          name: `Player ${index + 1}`,
          number: index + 1,
          pos: null,
          grid,
        },
      })),
      substitutes: [],
    };
  }

  function render(lineups: LineupDTO[]): HTMLElement {
    TestBed.configureTestingModule({
      providers: [
        FixtureLineupsStore,
        {
          provide: HttpFixtureLineupsService,
          useValue: { getLineups: () => of({ lineups, playerStatistics: [] }) },
        },
      ],
    });
    const fixture = TestBed.createComponent(FixtureLineupsComponent);
    TestBed.inject(FixtureLineupsStore).loadLineups(1);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it.each([
    { grids: [null, null] },
    { grids: ['1:1', null] },
    { grids: ['1:1', '2:'] },
  ])('keeps the list when starter grids are $grids', ({ grids }) => {
    const view = render([lineup(1, grids), lineup(2, ['1:1', '2:1'])]);
    const [home, away] = Array.from(view.querySelectorAll('.team'));

    expect(home.querySelector('.pitch')).toBeNull();
    expect(home.querySelectorAll('rs-fixture-lineup-player')).toHaveLength(2);
    expect(away.querySelectorAll('.pitch-player')).toHaveLength(2);
  });

  it('links both lineup team names to their own team pages', () => {
    const view = render([lineup(1, ['1:1']), lineup(2, ['1:1'])]);
    const home = view.querySelector('.team:not(.away) .team-name a');
    const away = view.querySelector('.team.away .team-name a');

    expect(home?.textContent?.trim()).toBe('Team 1');
    expect(home?.getAttribute('href')).toBe('/team/1');
    expect(away?.textContent?.trim()).toBe('Team 2');
    expect(away?.getAttribute('href')).toBe('/team/2');
  });

  it('shows the team name without a link when the ID is missing', () => {
    const withoutId = lineup(1, ['1:1']);
    withoutId.team.id = null;
    const view = render([withoutId]);

    expect(view.querySelector('.team-name')?.textContent?.trim()).toBe(
      'Team 1'
    );
    expect(view.querySelector('.team-name a')).toBeNull();
  });

  it('uses the existing empty state for placeholder lineups', () => {
    const placeholder = lineup(1, []);
    placeholder.startXI.push({
      player: { id: null, name: null, number: null, pos: null, grid: null },
    });
    const view = render([placeholder, lineup(2, [])]);

    expect(view.textContent).toContain('Keine Aufstellungen verfügbar');
    expect(view.querySelector('.team')).toBeNull();
  });

  it('keeps an away substitutes list beside an empty home lineup', () => {
    const away = lineup(2, []);
    away.substitutes = lineup(2, [null]).startXI;
    const view = render([lineup(1, []), away]);

    expect(view.querySelectorAll('.team')).toHaveLength(1);
    expect(view.querySelector('.away')?.textContent).toContain('Player 1');
    expect(view.querySelector('.pitch')).toBeNull();
  });

  it.each([
    { teamId: 1, logo: null },
    { teamId: 1, logo: 'https://media.api-sports.io/football/teams/1.png' },
    { teamId: null, logo: null },
  ])(
    'uses local logos and preserves the fallback with team ID $teamId and logo $logo',
    ({ teamId, logo }) => {
      const requests: Subject<MatchLineupsResult>[] = [];
      TestBed.configureTestingModule({
        providers: [
          FixtureLineupsStore,
          {
            provide: HttpFixtureLineupsService,
            useValue: {
              getLineups: () => {
                const request = new Subject<MatchLineupsResult>();
                requests.push(request);
                return request;
              },
            },
          },
        ],
      });
      const fixture = TestBed.createComponent(FixtureLineupsComponent);
      const store = TestBed.inject(FixtureLineupsStore);
      store.loadLineups(123);
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain(
        'Aufstellungen werden geladen'
      );

      requests[0].next({
        lineups: [
          {
            team: { id: teamId, name: 'Germany', logo, colors: null },
            formation: '4-3-3',
            startXI: [
              {
                player: {
                  id: 10,
                  name: 'F. Wirtz',
                  number: 17,
                  pos: 'M',
                  grid: '1:1',
                },
              },
            ],
            substitutes: [],
            coach: { id: null, name: null, photo: null },
          },
        ],
        playerStatistics: [],
      });
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('Deutschland');
      expect(
        fixture.nativeElement.querySelector(
          '.team-header .missing-image-placeholder'
        )
      ).not.toBeNull();

      const teamLogo = fixture.nativeElement.querySelector(
        '.team-header img'
      ) as HTMLImageElement | null;

      if (teamId !== null) {
        expect(teamLogo?.getAttribute('src')).toBe(
          'assets/images/team-logo-responsive/14x14/1@1x.png'
        );
        expect(teamLogo?.getAttribute('srcset')).toBe(
          'assets/images/team-logo-responsive/14x14/1@1x.png 1x, ' +
            'assets/images/team-logo-responsive/14x14/1@2x.png 2x, ' +
            'assets/images/team-logo-responsive/14x14/1@3x.png 3x'
        );
        teamLogo?.dispatchEvent(new Event('error'));
        fixture.detectChanges();
      }

      expect(
        fixture.nativeElement.querySelector('.team-header img')
      ).toBeNull();
      expect(
        fixture.nativeElement.querySelector(
          '.team-header .missing-image-placeholder'
        )
      ).not.toBeNull();
      expect(
        fixture.nativeElement
          .querySelector('.pitch-player-name')
          .textContent.trim()
      ).toBe('Wirtz');
      expect(fixture.nativeElement.textContent).toContain('Mittelfeld');

      store.loadLineups(123);
      fixture.detectChanges();
      requests[1].error(new Error('Unavailable'));
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain(
        'Aktualisierung der Aufstellungen fehlgeschlagen'
      );
      expect(fixture.nativeElement.textContent).toContain('Wirtz');
    }
  );
});
