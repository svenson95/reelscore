import type { RoundMapOverride } from '../../round-label.helper';

export const NATIONS_LEAGUE_FROM_2024_ROUND_MAP = {
  'Play-offs A/B': () => ({
    default: 'Play-offs A/B',
    header: 'Play-offs A/B',
  }),

  'Play-offs B/C': () => ({
    default: 'Play-offs B/C',
    header: 'Play-offs B/C',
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
    default: 'Spiel um 3. Platz',
    header: '3. Platz',
  }),

  Final: () => ({
    default: 'Finale',
    header: 'Finale',
  }),

  'Play-offs C/D': () => ({
    default: 'Play-offs C/D',
    header: 'Play-offs C/D',
  }),
} satisfies RoundMapOverride;
