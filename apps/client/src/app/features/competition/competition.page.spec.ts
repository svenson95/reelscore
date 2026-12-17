import { DatePipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {
  CUSTOM_ELEMENTS_SCHEMA,
  signal,
  type WritableSignal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { SeoService } from '@app/core';
import {
  type CompetitionData,
  GroupDetailLayoutComponent,
  LeagueService,
  RouteService,
  SELECT_COMPETITION_DATA_FLAT,
  TabPanelDirective,
  TeamNamePipe,
  ThemeService,
} from '@app/shared';

import { CompetitionDetailsService } from './data-access/competition-details.service';

import {
  CompetitionStandingsStore,
  LastFixturesStore,
  NextFixturesStore,
  TopAssistsStore,
  TopScorersStore,
} from './state';

import { CompetitionPage } from './competition.page';

const createPointerEvent = (
  type: string,
  pointer: { pointerId: number; clientX: number; clientY: number }
): Event => {
  const event = new Event(type, { bubbles: true });

  Object.defineProperties(event, {
    pointerType: { value: 'touch' },
    pointerId: { value: pointer.pointerId },
    clientX: { value: pointer.clientX },
    clientY: { value: pointer.clientY },
  });

  return event;
};

const swipe = (element: HTMLElement, startX: number, endX: number): void => {
  element.dispatchEvent(
    createPointerEvent('pointerdown', {
      pointerId: 1,
      clientX: startX,
      clientY: 100,
    })
  );
  element.dispatchEvent(
    createPointerEvent('pointerup', {
      pointerId: 1,
      clientX: endX,
      clientY: 104,
    })
  );
};

describe('CompetitionPage', () => {
  let selectedLeague: WritableSignal<CompetitionData | undefined>;
  let route: WritableSignal<string | undefined>;
  let stores: {
    lastFixtures: { loadLastFixtures: jest.Mock };
    nextFixtures: { loadNextFixtures: jest.Mock };
    standings: { loadStandings: jest.Mock };
    topScorers: { loadTopScorers: jest.Mock };
    topAssists: { loadTopAssists: jest.Mock };
  };
  const seoService = { setTitle: jest.fn<void, [string | null | undefined]>() };

  beforeEach(async () => {
    selectedLeague = signal<CompetitionData | undefined>(undefined);
    route = signal<string | undefined>(undefined);
    stores = {
      lastFixtures: { loadLastFixtures: jest.fn() },
      nextFixtures: { loadNextFixtures: jest.fn() },
      standings: { loadStandings: jest.fn() },
      topScorers: { loadTopScorers: jest.fn() },
      topAssists: { loadTopAssists: jest.fn() },
    };

    await TestBed.configureTestingModule({
      imports: [CompetitionPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        CompetitionDetailsService,
      ],
    })
      .overrideComponent(CompetitionPage, {
        set: {
          imports: [
            DatePipe,
            GroupDetailLayoutComponent,
            TabPanelDirective,
            TeamNamePipe,
          ],
          schemas: [CUSTOM_ELEMENTS_SCHEMA],
          providers: [
            {
              provide: ThemeService,
              useValue: { isSystemDark: signal(false) },
            },
            {
              provide: LeagueService,
              useValue: {
                selectedLeague,
                setSelectedLeague: (competition: CompetitionData | undefined) =>
                  selectedLeague.set(competition),
              },
            },
            {
              provide: RouteService,
              useValue: { url: route.asReadonly() },
            },
            { provide: LastFixturesStore, useValue: stores.lastFixtures },
            { provide: NextFixturesStore, useValue: stores.nextFixtures },
            { provide: CompetitionStandingsStore, useValue: stores.standings },
            { provide: TopScorersStore, useValue: stores.topScorers },
            { provide: TopAssistsStore, useValue: stores.topAssists },
            { provide: SeoService, useValue: seoService },
          ],
        },
      })
      .compileComponents();
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('shows the latest season and country, and clears details after a failed request', () => {
    const [competition, nextCompetition] = SELECT_COMPETITION_DATA_FLAT;
    const fixture = TestBed.createComponent(CompetitionPage);
    const root: HTMLElement = fixture.nativeElement;
    const http = TestBed.inject(HttpTestingController);

    route.set(`/competition/${competition.url}`);
    fixture.detectChanges();
    TestBed.tick();

    expect(
      root.querySelector('.competition-details')?.getAttribute('aria-busy')
    ).toBe('true');
    http
      .expectOne(
        (request) =>
          request.url.endsWith('/competitions/by-id') &&
          request.params.get('competition') === String(competition.id)
      )
      .flush({
        country: { name: 'Germany' },
        seasons: [
          { year: 2025, start: '2025-08-01', end: '2026-05-01' },
          { year: 2026, start: '2026-08-01', end: '2027-05-01' },
          { year: 2024, start: '2024-08-01', end: '2025-05-01' },
        ],
      });
    fixture.detectChanges();

    expect(root.querySelector('.competition-country')?.textContent).toContain(
      'Deutschland'
    );
    expect(root.querySelector('.competition-details')?.textContent).toContain(
      'Saison 2026'
    );

    route.set(`/competition/${nextCompetition.url}`);
    TestBed.tick();
    http
      .expectOne(
        (request) =>
          request.params.get('competition') === String(nextCompetition.id)
      )
      .flush(null, { status: 500, statusText: 'Error' });
    fixture.detectChanges();

    expect(
      root.querySelector('.competition-details')?.textContent?.trim()
    ).toBe('');
  });

  it('shows a season date only once when its start and end dates match', () => {
    const competition = SELECT_COMPETITION_DATA_FLAT[0];
    const fixture = TestBed.createComponent(CompetitionPage);
    const root: HTMLElement = fixture.nativeElement;

    route.set(`/competition/${competition.url}`);
    fixture.detectChanges();
    TestBed.tick();

    TestBed.inject(HttpTestingController)
      .expectOne((request) => request.url.endsWith('/competitions/by-id'))
      .flush({
        country: null,
        seasons: [
          { year: 2026, start: '2026-08-16', end: '2026-08-16' },
        ],
      });
    fixture.detectChanges();

    expect(
      root.querySelector('.competition-season-dates')?.textContent?.trim()
    ).toBe('16.08.2026');
  });

  it('loads each data store when the selected competition changes', () => {
    const competition = SELECT_COMPETITION_DATA_FLAT[0];
    const fixture = TestBed.createComponent(CompetitionPage);
    fixture.detectChanges();

    route.set(`/competition/${competition.url}`);
    TestBed.tick();

    TestBed.inject(HttpTestingController)
      .expectOne((request) => request.url.endsWith('/competitions/by-id'))
      .flush(null);

    expect(stores.lastFixtures.loadLastFixtures).toHaveBeenCalledWith(
      competition.id
    );
    expect(stores.nextFixtures.loadNextFixtures).toHaveBeenCalledWith(
      competition.id
    );
    expect(stores.standings.loadStandings).toHaveBeenCalledWith(
      competition.id,
      expect.any(String)
    );
    expect(stores.topScorers.loadTopScorers).toHaveBeenCalledWith(
      competition.id
    );
    expect(stores.topAssists.loadTopAssists).toHaveBeenCalledWith(
      competition.id
    );
  });

  it('updates the title for the selected competition and restores the fallback when the route changes', () => {
    const [competition, nextCompetition] = SELECT_COMPETITION_DATA_FLAT;
    const fixture = TestBed.createComponent(CompetitionPage);

    fixture.detectChanges();
    route.set(`/competition/${competition.url}`);
    TestBed.tick();

    TestBed.inject(HttpTestingController)
      .expectOne(
        (request) =>
          request.url.endsWith('/competitions/by-id') &&
          request.params.get('competition') === String(competition.id)
      )
      .flush(null);

    expect(seoService.setTitle).toHaveBeenCalledWith(competition.label);

    route.set(`/competition/${nextCompetition.url}`);
    TestBed.tick();

    expect(seoService.setTitle).toHaveBeenLastCalledWith(nextCompetition.label);
    TestBed.inject(HttpTestingController)
      .expectOne(
        (request) =>
          request.url.endsWith('/competitions/by-id') &&
          request.params.get('competition') === String(nextCompetition.id)
      )
      .flush(null);
  });

  it('keeps visited content mounted while switching competition tabs', () => {
    const fixture = TestBed.createComponent(CompetitionPage);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll(
      'rs-tab-navigation button'
    ) as NodeListOf<HTMLButtonElement>;

    expect(
      fixture.nativeElement.querySelector('rs-competition-last-fixtures')
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('rs-competition-next-fixtures')
    ).toBeNull();

    const panelSelectors = [
      'rs-competition-last-fixtures',
      'rs-competition-next-fixtures',
      'rs-competition-standings',
      'rs-competition-player-stats',
    ];

    for (const [index, selector] of panelSelectors.entries()) {
      buttons[index].click();
      fixture.detectChanges();

      expect(buttons[index].getAttribute('aria-pressed')).toBe('true');
      expect(fixture.nativeElement.querySelector(selector)).not.toBeNull();
    }

    expect(
      fixture.nativeElement.querySelector('rs-competition-last-fixtures')
        .parentElement.style.display
    ).toBe('none');
  });

  it('navigates to the next tab on a left swipe and spaces the content below the tab bar', () => {
    const fixture = TestBed.createComponent(CompetitionPage);
    fixture.detectChanges();

    const tabContent = fixture.nativeElement.querySelector(
      '.tab-content-transition'
    ) as HTMLElement;
    const tabBar = fixture.nativeElement.querySelector('rs-tab-navigation');

    swipe(tabContent, 180, 100);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll(
      'rs-tab-navigation button'
    ) as NodeListOf<HTMLButtonElement>;

    expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
    expect(
      fixture.nativeElement.querySelector('.tab-panel.slide-in')
    ).not.toBeNull();
    expect(tabBar.classList).toContain('group-detail-tabs');

    swipe(tabContent, 100, 180);
    fixture.detectChanges();

    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
  });
});
