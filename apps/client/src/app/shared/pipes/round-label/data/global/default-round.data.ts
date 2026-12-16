import { parseSplitRound } from '@reelscore-sdk/helpers';

import type { RoundMapOverride } from '../../round-label.helper';
import {
  groupLabel,
  groupLabelHeader,
  leagueLabel,
  roundNumber,
} from '../../round-label.helper';

export const DEFAULT_ROUND_MAP = {
  'Regular Season': (round) => ({
    default: `${roundNumber(round)}. Spieltag`,
    header: `${roundNumber(round)}. Spieltag`,
  }),

  'League Stage': (round) => ({
    default: `${roundNumber(round)}. Spieltag`,
    header: `${roundNumber(round)}. Spieltag`,
  }),

  'Group Stage': (round) => ({
    default: `Gruppenphase ${roundNumber(round)}. Spieltag`,
    header: `Gruppenphase #${roundNumber(round)}`,
  }),

  Group: (round, competitionId, locale) => {
    const splitRound = parseSplitRound(competitionId, round);
    if (!splitRound) {
      return { default: groupLabel(round), header: groupLabelHeader(round) };
    }

    const { label, matchday } = splitRound;
    if (locale.split('-')[0] === 'en') {
      return {
        default: `Group ${label} - Matchday ${matchday}`,
        header: `#${matchday} Group ${label}`,
      };
    }

    return {
      default: `Gruppe ${label} - ${matchday}. Spieltag`,
      header: `#${matchday} Gruppe ${label}`,
    };
  },

  League: (round, competitionId, locale) => {
    const splitRound = parseSplitRound(competitionId, round);
    if (!splitRound) {
      return {
        default: leagueLabel(round),
        header: `${roundNumber(round)}. Spieltag`,
      };
    }

    const { label, matchday } = splitRound;
    if (locale.split('-')[0] === 'en') {
      return {
        default: `Matchday ${matchday} - League ${label}`,
        header: `#${matchday} League ${label}`,
      };
    }

    return {
      default: `${matchday}. Spieltag - Liga ${label}`,
      header: `#${matchday} Liga ${label}`,
    };
  },

  '1st Round': () => ({
    default: '1. Runde',
    header: '1. Runde',
  }),

  '2nd Round': () => ({
    default: '2. Runde',
    header: '2. Runde',
  }),

  '3rd Round': () => ({
    default: '3. Runde',
    header: '3. Runde',
  }),

  '1st Qualifying Round': () => ({
    default: 'Qualifikation 1. Runde',
    header: 'Qualifikation #1',
  }),

  '2nd Qualifying Round': () => ({
    default: 'Qualifikation 2. Runde',
    header: 'Qualifikation #2',
  }),

  '3rd Qualifying Round': () => ({
    default: 'Qualifikation 3. Runde',
    header: 'Qualifikation #3',
  }),

  'Preliminary Round': () => ({
    default: 'Vorrunde',
    header: 'Vorrunde',
  }),

  'Play-offs': () => ({
    default: 'Ausscheidungsspiele',
    header: 'Ausscheidungsspiele',
  }),

  'Round of 128': () => ({
    default: '1/64-Finale',
    header: '1/64-Finale',
  }),

  'Round of 64': () => ({
    default: '1/32-Finale',
    header: '1/32-Finale',
  }),

  'Round of 32': () => ({
    default: '1/16-Finale',
    header: '1/16-Finale',
  }),

  'Round of 16': () => ({
    default: 'Achtelfinale',
    header: 'Achtelfinale',
  }),

  'Quarter-finals': () => ({
    default: 'Viertelfinale',
    header: 'Viertelfinale',
  }),

  'Semi-finals': () => ({
    default: 'Halbfinale',
    header: 'Halbfinale',
  }),

  '3rd Place Final': () => ({
    default: 'Spiel um dritten Platz',
    header: 'Spiel um Platz 3',
  }),

  Final: () => ({
    default: 'Finale',
    header: 'Finale',
  }),

  'Friendly International': () => ({
    default: '',
    header: '',
  }),
} satisfies RoundMapOverride;
