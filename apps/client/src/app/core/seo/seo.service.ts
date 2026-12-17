import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';

import { filter } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly titlePrefix = 'reelscore – ';
  private readonly defaultTitle = this.titlePrefix + 'Live-Fußball & Analysen';
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly meta = inject(Meta);
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private currentTitle = this.title.getTitle();

  init(): void {
    this.setTitle(undefined);
    this.router.events
      .pipe(
        filter(
          (event): event is NavigationEnd => event instanceof NavigationEnd
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => this.updateCanonicalUrl());
  }

  setTitle(title: string | null | undefined): void {
    const pageTitle = title?.trim();
    const nextTitle = pageTitle
      ? this.titlePrefix + pageTitle
      : this.defaultTitle;

    if (nextTitle === this.currentTitle) return;

    this.title.setTitle(nextTitle);
    this.currentTitle = nextTitle;
  }

  private updateCanonicalUrl(): void {
    const path = this.router.url.split(/[?#]/, 1)[0];
    const canonicalUrl = new URL(path, this.document.baseURI).href;
    const canonicalLink =
      this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]') ??
      this.document.head.appendChild(this.document.createElement('link'));

    canonicalLink.rel = 'canonical';
    canonicalLink.href = canonicalUrl;
    this.meta.updateTag({ property: 'og:url', content: canonicalUrl });
  }
}
