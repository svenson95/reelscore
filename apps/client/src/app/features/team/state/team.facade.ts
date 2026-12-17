import { computed, inject, Injectable, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

import { forkJoin, map, of, startWith, switchMap, tap } from 'rxjs';

import { TeamFixturesService } from '../data-access/team-fixtures.service';
import {
  findLatestSeasons,
  groupByCompetition,
} from '../utils/team-fixture-groups.utils';

@Injectable()
export class TeamFacade {
  private readonly route = inject(ActivatedRoute);
  private readonly fixtures = inject(TeamFixturesService);

  readonly selectedTabIndex = signal(0);

  readonly state = toSignal(
    this.route.paramMap.pipe(
      map((params) => params.get('teamId')),
      tap(() => this.selectedTabIndex.set(0)),
      switchMap((teamId) => this.loadTeam(teamId).pipe(startWith(null)))
    )
  );

  private readonly latestSeasons = computed(() => {
    const state = this.state();
    return findLatestSeasons([...(state?.last ?? []), ...(state?.next ?? [])]);
  });

  readonly resultGroups = computed(() =>
    groupByCompetition(this.state()?.last, this.latestSeasons())
  );
  readonly scheduleGroups = computed(() =>
    groupByCompetition(this.state()?.next, this.latestSeasons())
  );

  private loadTeam(teamId: string | null) {
    if (
      !teamId ||
      !/^[1-9]\d*$/.test(teamId) ||
      !Number.isSafeInteger(Number(teamId))
    ) {
      return of({ last: null, next: null, details: null, team: null });
    }

    return forkJoin({
      details: this.fixtures.loadDetails(teamId),
      last: this.fixtures.loadFixtures(teamId, 'last'),
      next: this.fixtures.loadFixtures(teamId, 'next'),
    }).pipe(
      map(({ details, last, next }) => {
        if (details) return { details, team: details.team, last, next };

        const fixture = last?.[0] ?? next?.[0];
        const fixtureTeam = [fixture?.teams.home, fixture?.teams.away].find(
          (team) => team?.id === Number(teamId)
        );
        return { last, next, details, team: fixtureTeam ?? null };
      })
    );
  }
}
