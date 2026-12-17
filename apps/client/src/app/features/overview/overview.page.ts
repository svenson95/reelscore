import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  type OnDestroy,
  type OnInit,
  signal,
  viewChild,
} from '@angular/core';

import { getTodayDateString } from '@reelscore-sdk/helpers';

import { SeoService } from '@app/core';

import type { RouteReuseLifecycle } from '../../config';

import { DateBarComponent, OverviewContentComponent } from './components';
import {
  OVERVIEW_SERVICE_PROVIDERS,
  OverviewRefreshService,
  SelectedDateService,
} from './data-access';

@Component({
  selector: 'div[rs-overview-page]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DateBarComponent, OverviewContentComponent],
  providers: [...OVERVIEW_SERVICE_PROVIDERS],
  styles: `
    :host ::ng-deep h2 { margin-left: 1rem; }
  `,
  template: `
    <nav
      aria-label="Date-Bar Navigation"
      rs-date-bar
      [class.animate-drop-from-top]="animateNavigation()"
    ></nav>

    <div rs-overview-content data-testid="overview-page"></div>
  `,
})
export class OverviewPage implements OnInit, OnDestroy, RouteReuseLifecycle {
  readonly animateNavigation = signal<boolean>(true);

  private readonly overviewContent = viewChild(OverviewContentComponent);
  private readonly refreshService = inject(OverviewRefreshService);
  private readonly selectedDateService = inject(SelectedDateService);
  private readonly seoService = inject(SeoService);

  private readonly pageTitleEffect = effect(() => {
    this.selectedDateService.selectedDay();
    this.updatePageTitle();
  });

  ngOnInit(): void {
    this.refreshService.init();
  }

  ngOnDestroy(): void {
    this.refreshService.destroy();
  }

  onRouteDetach(): void {
    this.animateNavigation.set(false);
    this.overviewContent()?.resetNavigationAnimation();
  }

  onRouteAttach(): void {
    this.animateNavigation.set(true);
    this.updatePageTitle();
  }

  private updatePageTitle(): void {
    const selectedDay = this.selectedDateService.selectedDay();
    const dateTitle =
      selectedDay === getTodayDateString()
        ? undefined
        : selectedDay.split('-').reverse().join('.');

    this.seoService.setTitle(dateTitle);
  }
}
