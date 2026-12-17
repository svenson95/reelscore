import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import type { CompetitionId } from '@reelscore-sdk/models';

import type { CompetitionDetails } from '@lib/shared';

import { environment } from '@app/environment';

@Injectable()
export class CompetitionDetailsService {
  private readonly http = inject(HttpClient);

  load(competition: CompetitionId) {
    return this.http.get<CompetitionDetails | null>(
      environment.api + 'competitions/by-id',
      { params: { competition } }
    );
  }
}
