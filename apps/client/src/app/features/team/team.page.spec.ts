import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from '@angular/router';

import { BehaviorSubject } from 'rxjs';

import { TeamPage } from './team.page';

describe('TeamPage', () => {
  it('loads team fixtures, handles tab selection and clears the previous team on navigation', () => {
    const paramMap = new BehaviorSubject(convertToParamMap({ teamId: '157' }));
    TestBed.configureTestingModule({
      imports: [TeamPage],
      providers: [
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

    request('157', 'last').flush([]);
    request('157', 'next').flush([], { status: 500, statusText: 'Error' });
    page.detectChanges();

    expect(root.textContent).toContain('Keine vergangenen Spiele');
    root
      .querySelectorAll<HTMLButtonElement>('rs-tab-navigation button')[1]
      .click();
    page.detectChanges();
    expect(root.textContent).toContain('Spiele konnten nicht geladen werden');

    paramMap.next(convertToParamMap({ teamId: '158' }));
    page.detectChanges();
    expect(root.textContent).toContain('Spiele werden geladen');

    request('158', 'last').flush([]);
    request('158', 'next').flush([
      {
        fixture: { id: 1, date: '2026-12-26T14:30:00Z' },
        teams: {
          home: { id: 157, name: 'Bayern Munich' },
          away: { id: 158, name: 'Werder Bremen' },
        },
      },
    ]);
    page.detectChanges();
    expect(root.querySelector('h1')?.textContent).toContain('Bremen');
    expect(root.textContent).toContain('Keine vergangenen Spiele');

    paramMap.next(convertToParamMap({ teamId: 'invalid' }));
    page.detectChanges();
    expect(root.textContent).toContain('Spiele konnten nicht geladen werden');
    http.verify();
  });
});
