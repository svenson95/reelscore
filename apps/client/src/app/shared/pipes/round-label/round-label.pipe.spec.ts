import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { COMPETITION_ID } from '@reelscore-sdk/constants';

import { RoundLabelPipe } from './round-label.pipe';

describe('RoundLabelPipe', () => {
  const nationsLeague = COMPETITION_ID.INTERNATIONAL_UEFA_NATIONS_LEAGUE;
  const europeanChampionship = COMPETITION_ID.INTERNATIONAL_EURO_CHAMPIONSHIP;

  it.each([
    [
      'de-DE',
      nationsLeague,
      'League A - 6',
      '6. Spieltag - Liga A',
      '#6 Liga A',
    ],
    [
      'en-GB',
      nationsLeague,
      'League A - 6',
      'Matchday 6 - League A',
      '#6 League A',
    ],
    [
      'de-DE',
      europeanChampionship,
      'Group B - 2',
      'Gruppe B - 2. Spieltag',
      '#2 Gruppe B',
    ],
    [
      'en',
      europeanChampionship,
      'Group B - 2',
      'Group B - Matchday 2',
      '#2 Group B',
    ],
    [
      'de-DE',
      nationsLeague,
      'Experimental Phase - 6',
      'Experimental Phase - 6',
      'Experimental Phase - 6',
    ],
    [
      'de-DE',
      nationsLeague,
      '3rd Place Final',
      'Spiel um 3. Platz',
      '3. Platz',
    ],
    [
      'de-DE',
      europeanChampionship,
      'Group Stage - 2',
      'Gruppenphase 2. Spieltag',
      'Gruppenphase #2',
    ],
    [
      'de-DE',
      COMPETITION_ID.GERMANY_BUNDESLIGA,
      'Group A - 2',
      'Gruppe  A  - 2. Spieltag',
      '#2 Gruppe  A ',
    ],
    [
      'de-DE',
      COMPETITION_ID.GERMANY_BUNDESLIGA,
      'League A - 2',
      'Liga  A  - 2. Spieltag',
      '2. Spieltag',
    ],
    [
      'en',
      COMPETITION_ID.GERMANY_BUNDESLIGA,
      'Regular Season - 6',
      '6. Spieltag',
      '6. Spieltag',
    ],
  ] satisfies [string, number, string, string, string][])(
    'formats %s labels for competition %i and round %s',
    (locale, id, round, fullLabel, compactLabel) => {
      TestBed.configureTestingModule({
        providers: [{ provide: LOCALE_ID, useValue: locale }],
      });
      const pipe = TestBed.runInInjectionContext(() => new RoundLabelPipe());
      const context = { id, season: 2026 };

      expect(pipe.transform(round, context)).toBe(fullLabel);
      expect(pipe.transform(round, { ...context, type: 'header' })).toBe(
        compactLabel
      );
    }
  );
});
