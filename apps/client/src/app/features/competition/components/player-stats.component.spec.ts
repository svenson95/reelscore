import { type Provider, signal, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import type { TopScorer } from '@reelscore-sdk/models';

import { TopAssistsStore, TopScorersStore } from '../state';

import { PlayerStatsComponent } from './player-stats.component';

describe('PlayerStatsComponent', () => {
  it('shows translated nationalities and flags for scorers and assist providers', () => {
    const topScorers = signal({ response: [createTopScorer('Germany')] });
    const topAssists = signal({ response: [createTopScorer('Romania')] });
    const fixture = createPanel(PlayerStatsComponent, [
      {
        provide: TopScorersStore,
        useValue: {
          topScorers,
          isLoading: signal(false),
          error: signal<unknown>(null),
        },
      },
      {
        provide: TopAssistsStore,
        useValue: {
          topAssists,
          isLoading: signal(false),
          error: signal<unknown>(null),
        },
      },
    ]);

    const flags = fixture.nativeElement.querySelectorAll(
      '.player-nationality-flag'
    ) as NodeListOf<HTMLImageElement>;

    expect(flags).toHaveLength(2);
    expect(flags[0].getAttribute('src')).toBe(
      'https://media.api-sports.io/flags/de.svg'
    );
    expect(flags[0].getAttribute('alt')).toBe('Deutschland');
    expect(flags[1].getAttribute('src')).toBe(
      'https://media.api-sports.io/flags/ro.svg'
    );
    expect(flags[1].getAttribute('alt')).toBe('Rumänien');
  });

  it('shows loading, no-data, and error states for player statistics', () => {
    const topScorers = signal<{ response: never[] } | null>(null);
    const topAssists = signal<{ response: never[] } | null>(null);
    const topScorersStore = {
      topScorers,
      isLoading: signal(true),
      error: signal<unknown>(null),
    };
    const topAssistsStore = {
      topAssists,
      isLoading: signal(true),
      error: signal<unknown>(null),
    };
    const fixture = createPanel(PlayerStatsComponent, [
      { provide: TopScorersStore, useValue: topScorersStore },
      { provide: TopAssistsStore, useValue: topAssistsStore },
    ]);

    expect(fixture.nativeElement.textContent).toContain(
      'Spieler-Statistiken werden geladen'
    );
    expect(
      fixture.nativeElement.querySelectorAll('rs-page-title')
    ).toHaveLength(2);

    topScorersStore.isLoading.set(false);
    topAssistsStore.isLoading.set(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Keine Daten gefunden');

    topScorers.set({ response: [] });
    topAssists.set({ response: [] });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Keine Torschützen vorhanden'
    );
    expect(fixture.nativeElement.textContent).toContain(
      'Keine Vorlagengeber vorhanden'
    );
    expect(
      fixture.nativeElement.querySelectorAll('rs-page-title')
    ).toHaveLength(2);
    expect(
      fixture.nativeElement.querySelector('div.column-empty')
    ).not.toBeNull();

    topScorers.set(null);
    topScorersStore.error.set(new Error('Request failed'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Spieler-Statistiken konnten nicht geladen werden'
    );
    expect(
      fixture.nativeElement.querySelectorAll('rs-page-title')
    ).toHaveLength(2);
  });

  it('shows an error when top assists cannot be loaded', () => {
    const fixture = createPanel(PlayerStatsComponent, [
      {
        provide: TopScorersStore,
        useValue: {
          topScorers: signal<{ response: never[] } | null>(null),
          isLoading: signal(false),
          error: signal<unknown>(null),
        },
      },
      {
        provide: TopAssistsStore,
        useValue: {
          topAssists: signal<{ response: never[] } | null>(null),
          isLoading: signal(false),
          error: signal<unknown>(new Error('Top assists request failed')),
        },
      },
    ]);

    expect(fixture.nativeElement.textContent).toContain(
      'Spieler-Statistiken konnten nicht geladen werden'
    );
    expect(
      fixture.nativeElement.querySelectorAll('rs-page-title')
    ).toHaveLength(2);
  });
});

function createTopScorer(nationality: string): TopScorer {
  return {
    player: {
      id: 1,
      name: 'Test Player',
      firstname: 'Test',
      lastname: 'Player',
      age: 24,
      birth: { date: '2000-01-01', place: '', country: '' },
      nationality,
      height: '',
      weight: '',
      injured: false,
      photo: '',
    },
    statistics: [
      {
        team: { id: 1, name: 'Test FC', logo: '' },
        league: {
          id: 78,
          name: 'Bundesliga',
          country: 'Germany',
          logo: '',
          flag: null,
          season: 2026,
        },
        games: {
          appearences: 1,
          lineups: 1,
          minutes: 90,
          number: null,
          position: 'Attacker',
          rating: null,
          captain: false,
        },
        substitutes: { in: 0, out: 0, bench: 0 },
        shots: { total: null, on: null },
        goals: { total: 1, conceded: null, assists: 1, saves: null },
        passes: { total: null, key: null, accuracy: null },
        tackles: { total: null, blocks: null, interceptions: null },
        duels: { total: null, won: null },
        dribbles: { attempts: null, success: null, past: null },
        fouls: { drawn: null, committed: null },
        cards: { yellow: null, yellowred: null, red: null },
        penalty: {
          won: null,
          commited: null,
          scored: 0,
          missed: null,
          saved: null,
        },
      },
    ],
  };
}

function createPanel<TComponent>(
  component: Type<TComponent>,
  providers: Provider[]
): ComponentFixture<TComponent> {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ imports: [component], providers });

  const fixture = TestBed.createComponent(component);
  fixture.detectChanges();

  return fixture;
}
