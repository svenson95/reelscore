import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';

import { isCompetitionWithMultipleGroups } from '@reelscore-sdk/helpers';

import {
  getStandingsGroups,
  PageTitleComponent,
  ReplayAnimationOnNavigationDirective,
  showHomeAndAwayStandings,
  StandingsTableComponent,
} from '@app/shared';

import { CompetitionStandingsStore } from '../state';

@Component({
  selector: 'rs-competition-standings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageTitleComponent,
    StandingsTableComponent,
    ReplayAnimationOnNavigationDirective,
  ],
  styles: `
    :host {
      @apply flex flex-col gap-rs1;
    }

    .standings-container {
      @apply flex flex-wrap items-start justify-center gap-rs2;
    }

    .home-and-away-standings {
      @apply flex w-full flex-col justify-center gap-rs2 md:flex-row md:px-3;

      rs-standings-table { @apply min-w-0 md:flex-1; }
    }
  `,
  template: `
    <rs-page-title title="Tabellen"></rs-page-title>

    <div class="standings-container">
      @let leagueData = league(); @let groups = standingGroups(); @if
      (leagueData && groups.length) { @if (hasMultipleGroups()) { @for
      (multipleStanding of groups; track $index) {
      <rs-standings-table
        class="animate-fade-in"
        rsReplayAnimationOnNavigation
        [ranks]="multipleStanding"
        [league]="leagueData"
      />
      } } @else {
      <rs-standings-table
        class="animate-fade-in"
        rsReplayAnimationOnNavigation
        [ranks]="groups[0]"
        [league]="leagueData"
      />

      @if (showHomeAndAwayStandings()) {
      <div class="home-and-away-standings">
        <rs-standings-table
          class="animate-fade-in"
          rsReplayAnimationOnNavigation
          [ranks]="groups[1]"
          [league]="leagueData"
          header="Heimtabelle"
        />

        <rs-standings-table
          class="animate-fade-in"
          rsReplayAnimationOnNavigation
          [ranks]="groups[2]"
          [league]="leagueData"
          header="Auswärtstabelle"
        />
      </div>
      } } } @else if (isLoading()) {
      <p class="no-data">Tabelle wird geladen ...</p>
      } @else if (error()) {
      <p class="no-data">Die Tabelle konnte nicht geladen werden.</p>
      } @else {
      <p class="no-data">Keine Tabelle vorhanden</p>
      }
    </div>
  `,
})
export class CompetitionStandingsComponent {
  private readonly store = inject(CompetitionStandingsStore);

  private readonly standings = this.store.standings;
  readonly isLoading = this.store.isLoading;
  readonly error = this.store.error;

  readonly league = computed(() => this.standings()?.league ?? null);

  readonly standingGroups = computed(() => {
    const standings = this.standings();
    return standings ? getStandingsGroups(standings) : [];
  });

  readonly hasMultipleGroups = computed<boolean>(() => {
    const standings = this.standings();
    if (standings === null) return false;

    return isCompetitionWithMultipleGroups(
      standings.league.id,
      standings.league.season
    );
  });

  readonly showHomeAndAwayStandings = computed<boolean>(() => {
    const standings = this.standings();
    if (standings === null) return false;

    return showHomeAndAwayStandings(standings);
  });
}
