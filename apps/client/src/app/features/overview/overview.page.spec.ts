import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { getTodayDateString } from '@reelscore-sdk/helpers';

import { SeoService } from '@app/core';

import { OverviewRefreshService, SelectedDateService } from './data-access';

import { OverviewPage } from './overview.page';

describe('OverviewPage', () => {
  let fixture: ComponentFixture<OverviewPage>;

  const overviewRefreshServiceMock = {
    init: jest.fn(),
    destroy: jest.fn(),
  };
  const selectedDay = signal('2026-02-01');
  const seoServiceMock = {
    setTitle: jest.fn<void, [string | null | undefined]>(),
  };

  beforeEach(() => {
    overviewRefreshServiceMock.init.mockReset();
    overviewRefreshServiceMock.destroy.mockReset();
    selectedDay.set('2026-02-01');
    seoServiceMock.setTitle.mockReset();

    TestBed.configureTestingModule({
      imports: [OverviewPage],
    });

    TestBed.overrideComponent(OverviewPage, {
      set: {
        imports: [],
        providers: [
          {
            provide: OverviewRefreshService,
            useValue: overviewRefreshServiceMock,
          },
          { provide: SelectedDateService, useValue: { selectedDay } },
          { provide: SeoService, useValue: seoServiceMock },
        ],
        template: '',
      },
    });

    fixture = TestBed.createComponent(OverviewPage);
  });

  describe('lifecycle', () => {
    it('updates the title for a selected date and restores the default title for today', () => {
      fixture.detectChanges();

      expect(seoServiceMock.setTitle).toHaveBeenLastCalledWith('01.02.2026');

      selectedDay.set(getTodayDateString());
      fixture.detectChanges();

      expect(seoServiceMock.setTitle).toHaveBeenLastCalledWith(undefined);

      seoServiceMock.setTitle('reelscore – Bundesliga');
      seoServiceMock.setTitle.mockClear();
      fixture.componentInstance.onRouteAttach();

      expect(seoServiceMock.setTitle).toHaveBeenCalledTimes(1);
      expect(seoServiceMock.setTitle).toHaveBeenCalledWith(undefined);
    });

    it('should initialize overview refresh service', () => {
      fixture.detectChanges();

      expect(overviewRefreshServiceMock.init).toHaveBeenCalledTimes(1);
    });

    it('should destroy overview refresh service', () => {
      fixture.detectChanges();

      fixture.destroy();

      expect(overviewRefreshServiceMock.destroy).toHaveBeenCalledTimes(1);
    });

    it('should animate navigation again after the cached route is reattached', () => {
      fixture.componentInstance.onRouteDetach();
      expect(fixture.componentInstance.animateNavigation()).toBe(false);

      fixture.componentInstance.onRouteAttach();

      expect(fixture.componentInstance.animateNavigation()).toBe(true);
    });
  });
});
