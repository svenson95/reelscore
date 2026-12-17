import type { CompetitionDTO } from '@reelscore-sdk/models';

import { createMongooseModel } from '../mongodb.helper';

export const Competitions = createMongooseModel<CompetitionDTO>(
  'competitions',
  {
    league: { id: Number },
    country: { name: String },
    seasons: [{ year: Number, start: String, end: String }],
  },
  { collection: 'competitions', timestamps: false }
);
