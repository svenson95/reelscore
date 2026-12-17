import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { TeamDTO } from '@reelscore-sdk/models';

import { getNationalityFlagUrl, TeamNamePipe } from '@app/shared';

@Component({
  selector: 'rs-team-details',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, TeamNamePipe],
  styles: `
    .team-details { @apply mt-1 flex flex-col gap-1 text-rs-font-size-body-2; }
    .team-country { @apply flex items-center gap-2; }
    .detail-placeholder { @apply my-0.5 h-3 max-w-full; }
    .country-placeholder { @apply w-24; }
    .venue-placeholder { @apply w-40; }
    .founded-placeholder { @apply w-28; }
  `,
  template: `
    @let details = teamDetails(); @let venue = details?.venue; @if (loading()) {
    <div class="team-details" aria-hidden="true">
      <span class="rs-skeleton detail-placeholder country-placeholder"></span>
      <span class="rs-skeleton detail-placeholder venue-placeholder"></span>
      <span class="rs-skeleton detail-placeholder founded-placeholder"></span>
    </div>
    } @else if (details) {
    <div class="team-details">
      @if (!details.team.national && details.team.country; as country) {
      <p class="team-country">
        {{ country | teamName }}
        @if (nationalityFlagUrl(country); as flagUrl) {
        <img class="rs-nationality-flag" [src]="flagUrl" alt="" />
        }
      </p>
      } @if (venue && venue.name) {
      <p>
        {{ venue.name }}@if (venue.capacity; as capacity) {
        {{ ' (' + (capacity | number) + ')' }}
        }
      </p>
      } @if (details.team.founded; as founded) {
      <p>Gegründet {{ founded }}</p>
      }
    </div>
    }
  `,
})
export class TeamDetailsComponent {
  readonly teamDetails = input.required<TeamDTO | null>();
  readonly loading = input(false);

  protected readonly nationalityFlagUrl = getNationalityFlagUrl;
}
