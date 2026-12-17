import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { catchError, forkJoin, map, type Observable, of } from 'rxjs';

import type { ExtendedFixtureDTO } from '@reelscore-sdk/models';

import { environment } from '@app/environment';

@Injectable()
export class TeamFixturesService {
  private readonly http = inject(HttpClient);

  load(teamId: string | null): Observable<{
    last: ExtendedFixtureDTO[] | null;
    next: ExtendedFixtureDTO[] | null;
    team: ExtendedFixtureDTO['teams']['home'] | null;
  }> {
    if (
      !teamId ||
      !/^[1-9]\d*$/.test(teamId) ||
      !Number.isSafeInteger(Number(teamId))
    ) {
      return of({ last: null, next: null, team: null });
    }

    return forkJoin({
      last: this.loadFixtures(teamId, 'last'),
      next: this.loadFixtures(teamId, 'next'),
    }).pipe(
      map(({ last, next }) => {
        const fixture = last?.[0] ?? next?.[0];
        const team = [fixture?.teams.home, fixture?.teams.away].find(
          (team) => team?.id === Number(teamId)
        );
        return { last, next, team: team ?? null };
      })
    );
  }

  private loadFixtures(team: string, type: 'last' | 'next') {
    return this.http
      .get<ExtendedFixtureDTO[]>(environment.api + 'fixtures/by-team', {
        params: { team, type },
      })
      .pipe(catchError(() => of(null)));
  }
}
