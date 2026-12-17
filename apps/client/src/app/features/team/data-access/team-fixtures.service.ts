import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { catchError, of } from 'rxjs';

import type { ExtendedFixtureDTO, TeamDTO } from '@reelscore-sdk/models';

import { environment } from '@app/environment';

@Injectable()
export class TeamFixturesService {
  private readonly http = inject(HttpClient);

  loadDetails(team: string) {
    return this.http
      .get<TeamDTO | null>(environment.api + 'teams/by-id', {
        params: { team },
      })
      .pipe(catchError(() => of(null)));
  }

  loadFixtures(team: string, type: 'last' | 'next') {
    return this.http
      .get<ExtendedFixtureDTO[]>(environment.api + 'fixtures/by-team', {
        params: { team, type },
      })
      .pipe(catchError(() => of(null)));
  }
}
