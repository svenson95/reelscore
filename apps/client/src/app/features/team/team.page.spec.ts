import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from '@angular/router';

import { BehaviorSubject } from 'rxjs';

import { EXAMPLE_FIXTURE } from '@testing/client';

import { SeoService } from '@app/core';
import { ThemeService } from '@app/shared';

import { LOCALE_PROVIDER } from '../../config/locale.config';

import { TeamPage } from './team.page';

describe('TeamPage', () => {
  const seoServiceMock = {
    setTitle: jest.fn<void, [string | null | undefined]>(),
  };

  it.each([false, true])(
    'loads fixtures and shows the country only for clubs (national: %s)',
    (national) => {
      const paramMap = new BehaviorSubject(
        convertToParamMap({ teamId: '157' })
      );
      seoServiceMock.setTitle.mockReset();
      TestBed.configureTestingModule({
        imports: [TeamPage],
        providers: [
          LOCALE_PROVIDER,
          { provide: ThemeService, useValue: { isSystemDark: signal(false) } },
          { provide: SeoService, useValue: seoServiceMock },
          provideRouter([]),
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: ActivatedRoute, useValue: { paramMap } },
        ],
      });

      const page = TestBed.createComponent(TeamPage);
      const http = TestBed.inject(HttpTestingController);
      const request = (team: string, type: string) =>
        http.expectOne(
          (req) =>
            req.url.endsWith('/fixtures/by-team') &&
            req.params.get('team') === team &&
            req.params.get('type') === type
        );
      const root: HTMLElement = page.nativeElement;
      page.detectChanges();
      expect(root.textContent).toContain('Spiele werden geladen');
      expect(root.querySelector('h1')).toBeNull();
      expect(
        root.querySelectorAll('rs-team-details .rs-skeleton')
      ).toHaveLength(3);

      http
        .expectOne(
          (req) =>
            req.url.endsWith('/teams/by-id') && req.params.get('team') === '157'
        )
        .flush({
          team: {
            id: 157,
            name: national ? 'Germany' : 'Bayern München',
            national,
            country: 'Germany',
            founded: 1900,
          },
          venue: { name: 'Allianz Arena', capacity: 75000 },
        });
      request('157', 'last').flush([]);
      request('157', 'next').flush([], { status: 500, statusText: 'Error' });
      page.detectChanges();

      expect(root.querySelector('h1')?.textContent).toContain(
        national ? 'Deutschland' : 'Bayern'
      );
      expect(seoServiceMock.setTitle).toHaveBeenLastCalledWith(
        national ? 'Deutschland' : 'Bayern'
      );
      root
        .querySelector('header rs-responsive-image img')
        ?.dispatchEvent(new Event('load'));
      page.detectChanges();
      expect(root.querySelector('header .rs-skeleton')).toBeNull();
      const country = root.querySelector('.team-country');
      if (national) {
        expect(country).toBeNull();
      } else {
        expect(country?.textContent).toContain('Deutschland');
        expect(country?.querySelector('img')).not.toBeNull();
      }
      expect(root.textContent).toMatch(/Allianz Arena\s+\(75\.000\)/);
      expect(root.textContent).toContain('Gegründet 1900');
      expect(root.textContent).toContain('Keine vergangenen Spiele');
      root
        .querySelectorAll<HTMLButtonElement>('rs-tab-navigation button')[1]
        .click();
      page.detectChanges();
      expect(root.textContent).toContain('Spiele konnten nicht geladen werden');

      paramMap.next(convertToParamMap({ teamId: '158' }));
      page.detectChanges();
      expect(root.textContent).toContain('Spiele werden geladen');
      expect(seoServiceMock.setTitle).toHaveBeenLastCalledWith(
        national ? 'Deutschland' : 'Bayern'
      );

      http
        .expectOne(
          (req) =>
            req.url.endsWith('/teams/by-id') && req.params.get('team') === '158'
        )
        .flush(null);
      request('158', 'last').flush([]);
      const upcomingFixture = {
        ...EXAMPLE_FIXTURE,
        teams: {
          home: {
            ...EXAMPLE_FIXTURE.teams.home,
            id: 157,
            name: 'Bayern Munich',
          },
          away: {
            ...EXAMPLE_FIXTURE.teams.away,
            id: 158,
            name: 'Werder Bremen',
          },
        },
      };
      const upcomingFixtures = Array.from({ length: 6 }, (_, index) => ({
        ...upcomingFixture,
        fixture: {
          ...upcomingFixture.fixture,
          id: 1000 + index,
        },
      }));
      request('158', 'next').flush([
        {
          ...upcomingFixture,
          fixture: { ...upcomingFixture.fixture, id: 1007 },
          league: { ...upcomingFixture.league, id: 78, name: 'Bundesliga' },
        },
        ...upcomingFixtures,
        {
          ...upcomingFixture,
          fixture: {
            ...upcomingFixture.fixture,
            id: 1006,
          },
          league: {
            ...upcomingFixture.league,
            season: upcomingFixture.league.season - 1,
          },
        },
      ]);
      page.detectChanges();
      expect(root.querySelector('h1')?.textContent).toContain('Bremen');
      expect(seoServiceMock.setTitle).toHaveBeenLastCalledWith('Bremen');
      expect(root.querySelector('.team-details')).toBeNull();
      expect(root.textContent).toContain('Keine vergangenen Spiele');

      root
        .querySelector<HTMLButtonElement>('button[aria-label="Spielplan"]')
        ?.click();
      page.detectChanges();

      const groups = root.querySelectorAll('rs-fixture-group');
      expect(groups).toHaveLength(2);
      const group = groups[0];
      const visibleFixtures = () =>
        group?.querySelectorAll('rs-fixture-list-item').length;
      expect(visibleFixtures()).toBe(5);
      const buttons = () => Array.from(group?.querySelectorAll('button') ?? []);
      const clickAction = (label: string) => {
        const button = buttons().find(
          (item) => item.textContent?.trim() === label
        );
        expect(button).toBeDefined();
        button?.click();
        page.detectChanges();
      };

      clickAction('Weitere Spiele anzeigen');
      expect(visibleFixtures()).toBe(6);
      expect(
        buttons().map((button) => button.textContent?.trim())
      ).not.toContain('Weitere Spiele anzeigen');
      clickAction('Einklappen');
      expect(visibleFixtures()).toBe(5);
      expect(buttons().map((button) => button.textContent?.trim())).toContain(
        'Weitere Spiele anzeigen'
      );

      paramMap.next(convertToParamMap({ teamId: 'invalid' }));
      page.detectChanges();
      expect(root.textContent).toContain('Spiele konnten nicht geladen werden');
      http.verify();
    }
  );
});
