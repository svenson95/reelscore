import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { formatDateToYearMonthDay } from '@reelscore-sdk/helpers';
import type { ExtendedFixtureDTO } from '@reelscore-sdk/models';

import { FixtureListComponent } from '@app/shared';

@Component({
  selector: 'rs-team-fixtures',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, FixtureListComponent],
  template: `
    @if (fixtures(); as fixtures) {
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      @for (match of fixtures; track match.fixture.id) {
      <section class="rounded-rs bg-rs-button-bg p-rs1 shadow-rs">
        <h2 class="px-2 text-rs-font-size-body-3 font-medium">
          {{ match.league.name }} ·
          {{ fixtureDay(match.fixture.date) | date : 'dd.MM.yyyy' }}
        </h2>
        <rs-fixture-list [fixtures]="[match]" />
      </section>
      } @empty {
      <p>{{ emptyLabel() }}</p>
      }
    </div>
    } @else {
    <p role="status">Spiele konnten nicht geladen werden.</p>
    }
  `,
})
export class TeamFixturesComponent {
  readonly fixtures = input.required<ExtendedFixtureDTO[] | null>();
  readonly emptyLabel = input.required<string>();
  protected readonly fixtureDay = formatDateToYearMonthDay;
}
