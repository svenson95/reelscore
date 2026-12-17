import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  contentChildren,
  input,
  model,
  type TemplateRef,
} from '@angular/core';

import { TabPanelDirective } from '../directives';

import { BackButtonComponent } from './back-button/back-button.component';
import { ResponsiveImageComponent } from './responsive-image/responsive-image.component';

import { ReplayAnimationOnNavigationDirective } from './replay-animation-on-navigation.directive';
import {
  TabNavigationComponent,
  type TabNavigationItem,
} from './tab-navigation.component';
import { TabViewComponent } from './tab-view.component';

@Component({
  selector: 'rs-group-detail-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BackButtonComponent,
    NgTemplateOutlet,
    ReplayAnimationOnNavigationDirective,
    ResponsiveImageComponent,
    TabNavigationComponent,
    TabPanelDirective,
    TabViewComponent,
  ],
  styles: `
    :host { @apply block min-h-[70vh]; }
    header { @apply relative flex justify-center items-center mb-5; }
    header.has-details { @apply gap-4 px-3 pt-12; }
    .details { @apply w-60 min-w-0 break-words; }
    rs-back-button { @apply absolute top-3 left-3 z-10; }
    .image-wrapper { @apply grid place-items-center w-32 h-32 shrink-0 bg-rs-button-bg my-5 rounded-full shadow-rs; }
    .has-details .image-wrapper:not(.compact) { @apply w-24 h-24 sm:w-32 sm:h-32; }
    .image-wrapper.compact { @apply w-24 h-24; }
    .image-wrapper:not(.compact) rs-responsive-image { @apply h-12 w-12 sm:h-16 sm:w-16; }
    h1 { @apply text-xl font-semibold; }
    @media (max-width: 39.999rem) {
      .details h1 { font-size: var(--rs-font-size-body-1); }
      .details { font-size: var(--rs-font-size-body-3); }
    }
    .logo-placeholder { @apply rounded-full; }
    .title-placeholder { @apply mb-1 h-5 w-36 max-w-full; }
    .competition-title { @apply sr-only; }
    .group-detail-tabs { @apply mb-5; }
  `,
  template: `
    <header
      [class.has-details]="detailsTemplate()"
      [attr.aria-busy]="headerLoading()"
    >
      <rs-back-button
        class="back-button-entering"
        rsReplayAnimationOnNavigation="back-button-entering"
      />
      @if (logo(); as source) {
      <div class="image-wrapper" [class.compact]="logoSize() === 48">
        <rs-responsive-image
          [source]="source"
          [sourceSet]="logoSet()"
          altText=""
          [width]="logoSize()"
          [height]="logoSize()"
        />
      </div>
      } @else if (headerLoading()) {
      <div
        class="image-wrapper rs-skeleton logo-placeholder"
        [class.compact]="logoSize() === 48"
        aria-hidden="true"
      ></div>
      } @if (detailsTemplate(); as details) {
      <div class="details">
        @if (headerLoading()) {
        <span class="rs-skeleton title-placeholder" aria-hidden="true"></span>
        } @else if (title(); as title) {
        <h1>{{ title }}</h1>
        }
        <ng-container [ngTemplateOutlet]="details" />
      </div>
      } @else {
      <h1 class="competition-title">{{ title() }}</h1>
      }
    </header>

    <rs-tab-navigation
      class="group-detail-tabs"
      [ariaLabel]="navigationLabel()"
      [tabs]="tabs()"
      [selectedIndex]="selectedIndex()"
      (selectedIndexChange)="selectedIndex.set($event)"
    />
    <rs-tab-view [tabs]="tabs()" [(selectedIndex)]="selectedIndex">
      @for (panel of panels(); track panel) {
      <ng-template rsTabPanel>
        <ng-container [ngTemplateOutlet]="panel.template" />
      </ng-template>
      }
    </rs-tab-view>
  `,
})
export class GroupDetailLayoutComponent {
  readonly title = input.required<string | undefined>();
  readonly headerLoading = input(false);
  readonly logo = input<string>();
  readonly logoSet = input('');
  readonly logoSize = input<48 | 64>(64);
  readonly detailsTemplate = input<TemplateRef<unknown>>();

  readonly navigationLabel = input.required<string>();
  readonly tabs = input.required<readonly TabNavigationItem[]>();
  readonly selectedIndex = model(0);

  protected readonly panels = contentChildren(TabPanelDirective);
}
