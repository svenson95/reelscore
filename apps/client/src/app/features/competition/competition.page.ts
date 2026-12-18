import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';

import { catchError, of, startWith, switchMap } from 'rxjs';

import { SeoService } from '@app/core';
import {
  getCompetitionLogo,
  getCompetitionLogoSrcSet,
  getNationalityFlagUrl,
  GroupDetailLayoutComponent,
  LeagueService,
  type TabNavigationItem,
  TabPanelDirective,
  TeamNamePipe,
  ThemeService,
} from '@app/shared';

import { CompetitionDetailsService } from './data-access/competition-details.service';

import {
  CompetitionStandingsComponent,
  LastFixturesComponent,
  NextFixturesComponent,
  PlayerStatsComponent,
} from './components';
import { SERVICE_PROVIDERS } from './data-access';
import {
  CompetitionRouteContext,
  CompetitionStandingsStore,
  LastFixturesStore,
  NextFixturesStore,
  STORE_PROVIDERS,
  TopAssistsStore,
  TopScorersStore,
} from './state';

@Component({
  selector: 'div[rs-competition-page]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    GroupDetailLayoutComponent,
    TabPanelDirective,
    TeamNamePipe,
    CompetitionStandingsComponent,
    LastFixturesComponent,
    NextFixturesComponent,
    PlayerStatsComponent,
  ],
  providers: [...SERVICE_PROVIDERS, ...STORE_PROVIDERS],
  styles: `
    .competition-details { @apply mt-1 flex flex-col gap-1; }
    .competition-country { @apply flex items-center gap-2; }
    .detail-placeholder { @apply my-0.5 h-3 max-w-full; }
    .country-placeholder { @apply w-24; }
    .season-placeholder { @apply w-40; }
    .dates-placeholder { @apply w-28; }
  `,
  template: `
    <ng-template #competitionDetails>
      @if (details() === undefined) {
      <div class="competition-details" aria-busy="true">
        <span
          class="rs-skeleton detail-placeholder country-placeholder"
          aria-hidden="true"
        ></span>
        <span
          class="rs-skeleton detail-placeholder season-placeholder"
          aria-hidden="true"
        ></span>
        <span
          class="rs-skeleton detail-placeholder dates-placeholder"
          aria-hidden="true"
        ></span>
      </div>
      } @else {
      <div class="competition-details">
        @if (details()?.country?.name; as country) {
        <p class="competition-country">
          {{ country | teamName }}
          @if (nationalityFlagUrl(country); as flagUrl) {
          <img class="rs-nationality-flag" [src]="flagUrl" alt="" />
          }
        </p>
        } @if (latestSeason(); as season) {
        <p class="competition-season">Saison {{ season.year }}</p>
        <p class="competition-season-dates">
          {{ season.start | date : 'dd.MM.yyyy' }}@if (season.start !==
          season.end) { – {{ season.end | date : 'dd.MM.yyyy' }}
          }
        </p>
        }
      </div>
      }
    </ng-template>
    <rs-group-detail-layout
      data-testid="competition-page"
      [title]="league()?.label ?? 'Wettbewerb'"
      [headerLoading]="details() === undefined"
      [logo]="logo()"
      [logoSet]="logoSet()"
      [detailsTemplate]="competitionDetails"
      navigationLabel="Wettbewerbsnavigation"
      [tabs]="tabNavigationItems"
      [(selectedIndex)]="selectedTabIndex"
    >
      <ng-template rsTabPanel>
        <rs-competition-last-fixtures />
      </ng-template>

      <ng-template rsTabPanel>
        <rs-competition-next-fixtures />
      </ng-template>

      <ng-template rsTabPanel>
        <rs-competition-standings />
      </ng-template>

      <ng-template rsTabPanel>
        <rs-competition-player-stats />
      </ng-template>
    </rs-group-detail-layout>
  `,
})
export class CompetitionPage extends CompetitionRouteContext {
  private readonly lastFixturesStore = inject(LastFixturesStore);
  private readonly nextFixturesStore = inject(NextFixturesStore);
  private readonly standingsStore = inject(CompetitionStandingsStore);
  private readonly topScorersStore = inject(TopScorersStore);
  private readonly topAssistsStore = inject(TopAssistsStore);
  private readonly leagueService = inject(LeagueService);
  private readonly themeService = inject(ThemeService);
  private readonly competitionDetailsService = inject(
    CompetitionDetailsService
  );
  private readonly seoService = inject(SeoService);

  protected readonly tabNavigationItems: readonly TabNavigationItem[] = [
    { label: 'Ergebnisse', icon: 'playlist_add_check' },
    { label: 'Spielplan', icon: 'playlist_play' },
    { label: 'Tabellen', icon: 'format_list_numbered' },
    { label: 'Spieler-Statistiken', icon: 'format_list_numbered_rtl' },
  ];

  protected readonly selectedTabIndex = signal(0);

  protected readonly league = this.leagueService.selectedLeague;
  protected readonly nationalityFlagUrl = getNationalityFlagUrl;

  private readonly competitionId = computed(() => this.league()?.id);

  protected readonly details = toSignal(
    toObservable(this.competitionId).pipe(
      switchMap((id) =>
        id === undefined
          ? of(null)
          : this.competitionDetailsService.load(id).pipe(
              startWith(undefined),
              catchError(() => of(null))
            )
      )
    )
  );

  protected readonly latestSeason = computed(() => {
    const seasons = this.details()?.seasons ?? [];
    let latest: (typeof seasons)[number] | undefined;

    for (const season of seasons) {
      if (!latest || season.year > latest.year) {
        latest = season;
      }
    }

    return latest;
  });

  protected readonly logo = computed(() => {
    const league = this.league();
    return (
      league &&
      getCompetitionLogo(league.id, 64, 1, this.themeService.isSystemDark())
    );
  });
  protected readonly logoSet = computed(() => {
    const league = this.league();
    return league
      ? getCompetitionLogoSrcSet(
          league.id,
          64,
          this.themeService.isSystemDark()
        )
      : '';
  });

  private readonly leagueEffect = effect(() => {
    const competition = this.leagueService.selectedLeague();

    this.seoService.setTitle(competition?.label);

    if (!competition) return;

    this.lastFixturesStore.loadLastFixtures(competition.id);
    this.nextFixturesStore.loadNextFixtures(competition.id);
    this.standingsStore.loadStandings(competition.id, new Date().toISOString());
    this.topScorersStore.loadTopScorers(competition.id);
    this.topAssistsStore.loadTopAssists(competition.id);
  });
}
