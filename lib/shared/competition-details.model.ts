import type { CompetitionDTO } from '@reelscore-sdk/models';

export type CompetitionDetails = {
  country: Pick<CompetitionDTO['country'], 'name'>;
  seasons: Pick<CompetitionDTO['seasons'][number], 'year' | 'start' | 'end'>[];
};
