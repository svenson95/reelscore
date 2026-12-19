import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

import { formatDateToYearMonthDay } from '@reelscore-sdk/helpers';
import type { ExtendedFixtureDTO } from '@reelscore-sdk/models';

import { ThemeService } from '../../data-access';
import { RoundLabelPipe } from '../../pipes';
import {
  getCompetitionLogo,
  getCompetitionLogoSrcSet,
  SELECT_COMPETITION_DATA_FLAT,
} from '../../utils';
import { ResponsiveImageComponent } from '../responsive-image/responsive-image.component';

import { FixtureListComponent } from './fixture-list.component';

const FIXTURE_PAGE_SIZE = 5;

@Component({
  selector: 'rs-fixture-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    FixtureListComponent,
    MatButtonModule,
    RoundLabelPipe,
    ResponsiveImageComponent,
    RouterLink,
  ],
  styles: `
  :host { @apply flex flex-col w-full max-w-[450px] shadow-rs rounded-rs overflow-clip p-rs1 bg-rs-button-bg; }
  p { @apply text-rs-font-size-body-2 font-medium; }
  div.round { @apply w-full flex items-center gap-rs1; }
  div.logo-wrapper { @apply min-w-[40px] flex items-center gap-6; }
  div.days { @apply flex flex-col; }
  .group-date { @apply flex items-center gap-rs1 p-2 leading-[16px]; }
  .group-date-label { @apply min-w-0 text-rs-font-size-body-3 font-medium; }
  .list-actions { @apply mt-2 flex flex-wrap gap-rs1 justify-center; }
  .list-actions button {
    @apply shadow-none;
    --mat-button-text-state-layer-color: var(--mat-sys-on-surface);
    --mat-button-text-hover-state-layer-opacity: 0.08;
  }
  .group-date:not(.with-round)::after, .group-date.with-round::before { content: ""; @apply h-px flex-1 bg-rs-button-border; }
  .group-date.with-round { @apply justify-between text-rs-color-text-1; }
  .group-date.with-round::before { @apply order-1; }
  .match-date { @apply order-2 shrink-0 text-right; }
`,
  template: `
    <div class="round">
      <div class="logo-wrapper">
        <div class="competition-logo-small">
          <rs-responsive-image
            class="competition-corner"
            [source]="competitionLogo()"
            [sourceSet]="competitionLogoSet()"
            altText=""
            [width]="24"
            [height]="24"
          />
        </div>
      </div>
      <p>
        @if (league(); as league) { @if (showCompetitionName()) {
        <a class="rs-competition-link" [routerLink]="competitionLink()">
          {{ league.name }}
        </a>
        } @else {
        {{
          league.round | roundLabel : { id: league.id, season: league.season }
        }}
        } }
      </p>
    </div>

    <div class="days">
      @for (day of fixturesDays(); track day.key; let isLast = $last) {
      <div class="day">
        <div class="group-date" [class.with-round]="showCompetitionName()">
          @if (showCompetitionName()) { @if (day.league.round) {
          <p class="group-date-label">
            {{
              day.league.round
                | roundLabel : { id: day.league.id, season: day.league.season }
            }}
          </p>
          }
          <p class="group-date-label match-date">
            {{ day.date | date : 'dd.MM' }}
          </p>
          } @else {
          <p class="group-date-label">
            {{ day.date | date : 'cccc | dd.MM' }}
          </p>
          }
        </div>

        <rs-fixture-list
          class="fixtures-list"
          [fixtures]="day.fixtures"
          [isLastList]="isLast"
        />
      </div>
      }
    </div>
    @if (moreLabel(); as label) { @if (hasMoreFixtures() || expanded()) {
    <div class="list-actions">
      @if (hasMoreFixtures()) {
      <button type="button" mat-button (click)="showMore()">{{ label }}</button>
      } @if (expanded()) {
      <button type="button" mat-button (click)="showLess()">Einklappen</button>
      }
    </div>
    } }
  `,
})
export class FixtureGroupComponent {
  private readonly themeService = inject(ThemeService);

  readonly fixtures = input.required<ExtendedFixtureDTO[]>();
  readonly showCompetitionName = input(false);
  readonly moreLabel = input<string>();

  private readonly visibleCount = signal(FIXTURE_PAGE_SIZE);

  protected readonly hasMoreFixtures = computed(
    () => this.fixtures().length > this.visibleCount()
  );
  protected readonly expanded = computed(
    () => this.visibleCount() > FIXTURE_PAGE_SIZE
  );

  protected readonly league = computed(() => this.fixtures()[0]?.league);

  protected readonly competitionLink = computed(() => {
    const competition = SELECT_COMPETITION_DATA_FLAT.find(
      ({ id }) => id === this.league()?.id
    );
    return competition ? ['/competition', competition.url] : ['/'];
  });

  readonly competitionLogo = computed<string>(() =>
    getCompetitionLogo(
      this.league()?.id ?? -1,
      24,
      1,
      this.themeService.isSystemDark()
    )
  );

  readonly competitionLogoSet = computed<string>(() =>
    getCompetitionLogoSrcSet(
      this.league()?.id ?? -1,
      24,
      this.themeService.isSystemDark()
    )
  );

  readonly fixturesDays = computed(() => {
    const fixtures = this.moreLabel()
      ? this.fixtures().slice(0, this.visibleCount())
      : this.fixtures();
    const groups = new Map<
      string,
      {
        key: string;
        date: string;
        league: ExtendedFixtureDTO['league'];
        fixtures: ExtendedFixtureDTO[];
      }
    >();

    for (const fixture of fixtures) {
      const date = formatDateToYearMonthDay(fixture.fixture.date);
      const { league } = fixture;
      const key = this.showCompetitionName()
        ? date + ':' + league.season + ':' + league.round
        : date;
      const group = groups.get(key);
      if (group) {
        group.fixtures.push(fixture);
      } else {
        groups.set(key, { key, date, league, fixtures: [fixture] });
      }
    }

    return [...groups.values()];
  });

  protected showMore(): void {
    this.visibleCount.update((count) => count + FIXTURE_PAGE_SIZE);
  }

  protected showLess(): void {
    this.visibleCount.set(FIXTURE_PAGE_SIZE);
  }
}
