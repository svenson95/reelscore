import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

import { map, startWith, switchMap, tap } from 'rxjs';

import {
  getTeamLogo,
  getTeamLogoSrcSet,
  ResponsiveImageComponent,
  TabNavigationComponent,
  type TabNavigationItem,
  TabPanelDirective,
  TabViewComponent,
  TeamNamePipe,
} from '@app/shared';

import { TeamFixturesComponent } from './team-fixtures.component';
import { TeamFixturesService } from './team-fixtures.service';

@Component({
  selector: 'rs-team-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ResponsiveImageComponent,
    TabNavigationComponent,
    TabPanelDirective,
    TabViewComponent,
    TeamFixturesComponent,
    TeamNamePipe,
  ],
  providers: [TeamFixturesService],
  template: `
    <section data-testid="team-page" class="min-h-[70vh]">
      @if (state(); as state) {
      <header class="mb-5 flex items-center gap-3">
        @if (state.team; as team) {
        <rs-responsive-image
          [source]="teamLogo(team.id, 48)"
          [sourceSet]="teamLogoSet(team.id, 48)"
          altText=""
          [width]="48"
          [height]="48"
        />
        <h1 class="text-xl font-semibold">{{ team.name | teamName }}</h1>
        } @else {
        <h1 class="text-xl font-semibold">Mannschaft</h1>
        }
      </header>
      <rs-tab-navigation
        class="mb-5"
        ariaLabel="Mannschaftsnavigation"
        [tabs]="tabs"
        [selectedIndex]="selectedTabIndex()"
        (selectedIndexChange)="selectedTabIndex.set($event)"
      />
      <rs-tab-view [tabs]="tabs" [(selectedIndex)]="selectedTabIndex">
        <ng-template rsTabPanel>
          <rs-team-fixtures
            [fixtures]="state.last"
            emptyLabel="Keine vergangenen Spiele"
          />
        </ng-template>
        <ng-template rsTabPanel>
          <rs-team-fixtures
            [fixtures]="state.next"
            emptyLabel="Keine anstehenden Spiele"
          />
        </ng-template>
      </rs-tab-view>
      } @else {
      <p role="status">Spiele werden geladen …</p>
      }
    </section>
  `,
})
export class TeamPage {
  private readonly route = inject(ActivatedRoute);
  private readonly fixtures = inject(TeamFixturesService);

  protected readonly teamLogo = getTeamLogo;
  protected readonly teamLogoSet = getTeamLogoSrcSet;
  protected readonly selectedTabIndex = signal(0);
  protected readonly tabs: readonly TabNavigationItem[] = [
    { label: 'Ergebnisse', icon: 'playlist_add_check' },
    { label: 'Spielplan', icon: 'playlist_play' },
  ];

  protected readonly state = toSignal(
    this.route.paramMap.pipe(
      map((params) => params.get('teamId')),
      tap(() => this.selectedTabIndex.set(0)),
      switchMap((teamId) => this.fixtures.load(teamId).pipe(startWith(null)))
    )
  );
}
