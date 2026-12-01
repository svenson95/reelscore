import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'rs-lineup-list-heading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: flex; align-items: center; gap: 0.75rem; margin: 1.5rem 0.5rem 0.75rem; }
    h4 { display: flex; flex-shrink: 0; align-items: center; gap: 0.45rem; margin: 0; font-size: 0.95rem; font-weight: 500; text-transform: uppercase; font-style: italic; letter-spacing: 0.04em; }
    .marker { display: flex; flex-shrink: 0; gap: 0.2rem; transform: skewX(-16deg); }
    .marker::before, .marker::after { display: block; width: 2px; height: 12px; background: var(--rs-color-primary); content: ''; }
    .marker::before { opacity: 0.6; }
    .divider { height: 1px; min-width: 0.75rem; flex: 1; background: var(--rs-border-color-2); }
    .count { flex-shrink: 0; color: var(--rs-color-text-muted); font-size: 0.75rem; }
    @media (max-width: 480px) {
      :host { gap: 0.5rem; margin-top: 1.25rem; }
      h4 { font-size: 0.85rem; }
    }
  `,
  template: `
    <h4><span class="marker" aria-hidden="true"></span>{{ label() }}</h4>
    <span class="divider" aria-hidden="true"></span>
    <span class="count">{{ count() }} Spieler</span>
  `,
})
export class LineupListHeadingComponent {
  readonly label = input.required<string>();
  readonly count = input.required<number>();
}
