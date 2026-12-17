import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { FixtureGroupsComponent } from '@app/shared';

import { NextFixturesStore } from '../state';

@Component({
  selector: 'rs-competition-next-fixtures',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FixtureGroupsComponent],
  template: `
    <rs-fixture-groups
      title="Spielplan"
      [groups]="fixtures()"
      [loading]="isLoading()"
      [error]="!!error()"
      emptyLabel="Keine anstehenden Spiele"
      errorLabel="Der Spielplan konnte nicht geladen werden."
    />
  `,
})
export class NextFixturesComponent {
  private readonly store = inject(NextFixturesStore);

  readonly fixtures = this.store.fixtures;
  readonly isLoading = this.store.isLoading;
  readonly error = this.store.error;
}
