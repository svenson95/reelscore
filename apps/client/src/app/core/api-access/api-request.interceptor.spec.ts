import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { environment } from '@app/environment';

import { environment as previewEnvironment } from '../../../environments/environment.preview';

import { apiRequestInterceptor } from './api-request.interceptor';

describe('apiRequestInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;

  function setUpHttpClient(platform = 'browser') {
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: platform },
        provideHttpClient(withInterceptors([apiRequestInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  }

  afterEach(() => {
    httpTesting.verify();
    jest.restoreAllMocks();
  });

  it.each([
    ['browser', '/preview-api/'],
    ['server', previewEnvironment.api],
  ])('uses the correct API URL on the preview %s', (platform, api) => {
    setUpHttpClient(platform);
    jest.replaceProperty(environment, 'api', previewEnvironment.api);
    jest.replaceProperty(
      environment,
      'browserApi',
      previewEnvironment.browserApi
    );

    http
      .get(`${environment.api}fixtures/by-date`, {
        params: { date: '2026-10-01' },
      })
      .subscribe();

    const request = httpTesting.expectOne(
      `${api}fixtures/by-date?date=2026-10-01`
    );

    expect(request.request.timeout).toBe(10_000);
    request.flush([]);
  });

  it('should apply a timeout to API requests while preserving query parameters', () => {
    setUpHttpClient();
    const url = `${environment.api}standings/start-top-five`;

    http.get(url, { params: { date: '2026-10-01' } }).subscribe();

    const request = httpTesting.expectOne(`${url}?date=2026-10-01`);

    expect(request.request.timeout).toBe(10_000);

    request.flush([]);
  });

  it.each([5_000, 30_000])(
    'should preserve an explicitly configured timeout of %i ms',
    (timeout) => {
      setUpHttpClient();
      const url = `${environment.api}fixtures/by-date`;

      http.get(url, { timeout }).subscribe();

      const request = httpTesting.expectOne(url);

      expect(request.request.timeout).toBe(timeout);

      request.flush([]);
    }
  );

  it('should leave asset requests unchanged', () => {
    setUpHttpClient();
    const url = '/assets/icons/icon.svg';

    http.get(url).subscribe();

    const request = httpTesting.expectOne(url);

    expect(request.request.timeout).toBeUndefined();

    request.flush('');
  });
});
