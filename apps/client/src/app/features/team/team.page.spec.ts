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

import { ThemeService } from '@app/shared';

import { LOCALE_PROVIDER } from '../../config/locale.config';

import { TeamPage } from './team.page';

describe('TeamPage', () => {
  it.each([false, true])(
    'loads fixtures and shows the country only for clubs (national: %s)',
    (national) => {
      const paramMap = new BehaviorSubject(
        convertToParamMap({ teamId: '157' })
      );
      TestBed.configureTestingModule({
        imports: [TeamPage],
        providers: [
          LOCALE_PROVIDER,
          { provide: ThemeService, useValue: { isSystemDark: signal(false) } },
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

      http
        .expectOne(
          (req) =>
            req.url.endsWith('/teams/by-id') && req.params.get('team') === '158'
        )
        .flush(null);
      request('158', 'last').flush([]);
      request('158', 'next').flush([
        {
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
        },
      ]);
      page.detectChanges();
      expect(root.querySelector('h1')?.textContent).toContain('Bremen');
      expect(root.querySelector('.team-details')).toBeNull();
      expect(root.textContent).toContain('Keine vergangenen Spiele');

      paramMap.next(convertToParamMap({ teamId: 'invalid' }));
      page.detectChanges();
      expect(root.textContent).toContain('Spiele konnten nicht geladen werden');
      http.verify();
    }
  );
});
