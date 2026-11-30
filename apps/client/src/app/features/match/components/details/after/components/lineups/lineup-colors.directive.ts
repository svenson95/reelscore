import { computed, Directive, input } from '@angular/core';

import type { LineupDTO } from '@reelscore-sdk/models';

@Directive({
  selector: '[rsLineupColors]',
  host: {
    '[style.--kit-primary]': 'colors().primary',
    '[style.--kit-number]': 'colors().number',
    '[style.--kit-border]': 'colors().border',
  },
})
export class LineupColorsDirective {
  readonly teamColors = input.required<LineupDTO['team']['colors']>({
    alias: 'rsLineupColors',
  });
  readonly position = input<string | null>(null);

  protected readonly colors = computed(() => {
    const position = this.position()?.trim().toUpperCase();
    const isGoalkeeper = position === 'G' || position === 'GK';
    const colors = isGoalkeeper
      ? this.teamColors()?.goalkeeper
      : this.teamColors()?.player;

    return {
      primary: this.normalizeColor(colors?.primary),
      number: this.normalizeColor(colors?.number),
      border: this.normalizeColor(colors?.border),
    };
  });

  private normalizeColor(value: string | null | undefined): string | null {
    const color = value?.trim().replace(/^#/, '');

    return color && /^[0-9a-f]{6}$/i.test(color) ? `#${color}` : null;
  }
}
