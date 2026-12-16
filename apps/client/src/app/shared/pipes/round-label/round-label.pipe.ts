import type { PipeTransform } from '@angular/core';
import { inject, LOCALE_ID, Pipe } from '@angular/core';

import type {
  CompetitionRound,
  CompetitionRoundTranslated,
} from '@reelscore-sdk/models';

import {
  getCompetitionRoundLabel,
  type RoundLabelContext,
} from './round-label.helper';

@Pipe({
  name: 'roundLabel',
  standalone: true,
})
export class RoundLabelPipe implements PipeTransform {
  private readonly locale = inject(LOCALE_ID);

  transform(
    round: CompetitionRound,
    context: RoundLabelContext
  ): CompetitionRoundTranslated {
    return getCompetitionRoundLabel(round, context, this.locale);
  }
}
