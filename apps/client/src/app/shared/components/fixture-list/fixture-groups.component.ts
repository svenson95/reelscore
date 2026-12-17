import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';

import type { ExtendedFixtureDTO, FixtureId } from '@reelscore-sdk/models';

import { PageTitleComponent } from '../page-title.component';
import { ReplayAnimationOnNavigationDirective } from '../replay-animation-on-navigation.directive';

import { FixtureGroupComponent } from './fixture-group.component';

@Component({
  selector: 'rs-fixture-groups',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FixtureGroupComponent,
    PageTitleComponent,
    ReplayAnimationOnNavigationDirective,
  ],
  styles: `
    :host { @apply flex flex-col gap-rs1 pb-rs1; }
    .groups { @apply flex flex-wrap gap-rs2 px-3 items-start justify-center; }
    .group-column { display: contents; }
    .groups.stacked .group-column { @apply flex flex-col gap-rs2 w-full max-w-[450px]; }
    .groups.stacked { @apply grid grid-cols-[minmax(0,450px)] justify-items-center; }
    .groups.stacked.has-more-columns { @apply md:grid-cols-[repeat(2,minmax(0,450px))]; }
  `,
  template: `
    <rs-page-title [title]="title()" />
    @if (groups(); as groups) { @if (groups.length) {
    <div
      class="groups groups-entering"
      [class.stacked]="moreLabel()"
      [class.has-more-columns]="columns().length > 1"
      rsReplayAnimationOnNavigation="groups-entering"
    >
      @for (column of columns(); track $index) {
      <div class="group-column">
        @for (group of column; track groupKey(group)) {
        <rs-fixture-group
          [fixtures]="group"
          [showCompetitionName]="showCompetitionName()"
          [moreLabel]="moreLabel()"
        />
        }
      </div>
      }
    </div>
    } @else {
    <p class="no-data">{{ emptyLabel() }}</p>
    } } @else if (loading()) {
    <p class="no-data" role="status">Spiele werden geladen ...</p>
    } @else if (error()) {
    <p class="no-data" role="status">{{ errorLabel() }}</p>
    }
  `,
})
export class FixtureGroupsComponent {
  readonly title = input.required<string>();
  readonly groups = input.required<ExtendedFixtureDTO[][] | null>();
  readonly emptyLabel = input.required<string>();
  readonly loading = input(false);
  readonly error = input(false);
  readonly errorLabel = input('Spiele konnten nicht geladen werden.');
  readonly showCompetitionName = input(false);
  readonly moreLabel = input<string>();

  protected readonly columns = computed(() => {
    const groups = this.groups() ?? [];
    const [mainGroup, ...otherGroups] = groups;
    return this.moreLabel() && mainGroup && otherGroups.length
      ? [[mainGroup], otherGroups]
      : [groups];
  });

  protected groupKey(
    group: ExtendedFixtureDTO[]
  ): FixtureId | ExtendedFixtureDTO[] {
    return group[0]?.fixture?.id ?? group;
  }
}
