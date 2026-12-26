import { isPlatformBrowser } from '@angular/common';
import type { HttpInterceptorFn } from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';

import { environment } from '@app/environment';

const API_REQUEST_TIMEOUT_MS = 10_000;

export const apiRequestInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(environment.api)) {
    return next(request);
  }

  const url =
    environment.browserApi && isPlatformBrowser(inject(PLATFORM_ID))
      ? environment.browserApi + request.url.slice(environment.api.length)
      : request.url;

  // Bound each attempt so an unanswered request can reach the store's error state.
  return next(
    request.clone({
      url,
      timeout: request.timeout ?? API_REQUEST_TIMEOUT_MS,
    })
  );
};
