import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
} from '@angular/core';

import { SeoService } from '@app/core';
import {
  FixtureGroupsComponent,
  getTeamLogo,
  getTeamLogoSrcSet,
  GroupDetailLayoutComponent,
  shortTeamName,
  type TabNavigationItem,
  TabPanelDirective,
  TeamNamePipe,
} from '@app/shared';

import { TeamDetailsComponent } from './components/team-details.component';
import { TeamFixturesService } from './data-access/team-fixtures.service';
import { TeamFacade } from './state/team.facade';

@Component({
  selector: 'rs-team-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FixtureGroupsComponent,
    GroupDetailLayoutComponent,
    TabPanelDirective,
    TeamDetailsComponent,
    TeamNamePipe,
  ],
  providers: [TeamFixturesService, TeamFacade],
  template: `
    @let data = teamFacade.state(); @let team = data?.team;

    <ng-template #teamDetails>
      <rs-team-details
        [teamDetails]="data?.details ?? null"
        [loading]="!data"
      />
    </ng-template>
    <rs-group-detail-layout
      data-testid="team-page"
      [title]="team ? (team.name | teamName) : undefined"
      [headerLoading]="!data"
      [logo]="team ? teamLogo(team.id, 48) : undefined"
      [logoSet]="team ? teamLogoSet(team.id, 48) : ''"
      [logoSize]="48"
      [detailsTemplate]="teamDetails"
      navigationLabel="Mannschaftsnavigation"
      [tabs]="tabs"
      [(selectedIndex)]="teamFacade.selectedTabIndex"
    >
      <ng-template rsTabPanel>
        <rs-fixture-groups
          title="Ergebnisse"
          [groups]="teamFacade.resultGroups()"
          [loading]="!data"
          [error]="data?.last === null"
          emptyLabel="Keine vergangenen Spiele"
          [showCompetitionName]="true"
          moreLabel="Mehr anzeigen"
        />
      </ng-template>
      <ng-template rsTabPanel>
        <rs-fixture-groups
          title="Spielplan"
          [groups]="teamFacade.scheduleGroups()"
          [loading]="!data"
          [error]="data?.next === null"
          emptyLabel="Keine anstehenden Spiele"
          [showCompetitionName]="true"
          moreLabel="Weitere Spiele anzeigen"
        />
      </ng-template>
    </rs-group-detail-layout>
  `,
})
export class TeamPage {
  protected readonly teamFacade = inject(TeamFacade);
  private readonly seoService = inject(SeoService);

  private readonly pageTitleEffect = effect(() => {
    const teamState = this.teamFacade.state();

    if (teamState === undefined || teamState === null) return;

    const teamName = teamState.team?.name;
    this.seoService.setTitle(teamName ? shortTeamName(teamName) : undefined);
  });

  protected readonly teamLogo = getTeamLogo;
  protected readonly teamLogoSet = getTeamLogoSrcSet;

  protected readonly tabs: readonly TabNavigationItem[] = [
    { label: 'Ergebnisse', icon: 'playlist_add_check' },
    { label: 'Spielplan', icon: 'playlist_play' },
    { label: 'Tabellen', icon: 'format_list_numbered', disabled: true },
    { label: 'Kader', icon: 'groups', disabled: true },
    { label: 'Statistiken', icon: 'bar_chart', disabled: true },
  ];
}
