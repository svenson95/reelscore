import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { EXAMPLE_FIXTURE, renderComponent } from '@testing/client';

import { ALLIANZ_ARENA_ID, VENUE_IDS } from '@app/shared';

import { ScrollService, VenueImageService } from './data-access';

import { MatchHeaderComponent } from './match-header.component';

const scrollServiceMock = {
  observeScrollPosition: jest.fn(),
  destroy: jest.fn(),
  setAnimationWrapper: jest.fn(),
  hasVisibleHeight: signal(true),
};

const venueImageServiceMock = {
  setVenueId: jest.fn(),
  hasValidVenueBackground: signal(false),
  venueBackgroundLoaded: signal(false),
  venueBackgroundImage: signal(undefined),
};

describe('MatchHeaderComponent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    venueImageServiceMock.hasValidVenueBackground.set(false);
    venueImageServiceMock.venueBackgroundLoaded.set(false);

    TestBed.configureTestingModule({
      imports: [MatchHeaderComponent],
      providers: [provideRouter([])],
    }).overrideComponent(MatchHeaderComponent, {
      set: {
        providers: [
          { provide: ScrollService, useValue: scrollServiceMock },
          { provide: VenueImageService, useValue: venueImageServiceMock },
        ],
      },
    });
  });

  it('updates the venue, observes scrolling and cleans up when destroyed', () => {
    const componentFixture = renderComponent(MatchHeaderComponent, {
      data: null,
      highlights: null,
    });

    expect(venueImageServiceMock.setVenueId).toHaveBeenLastCalledWith(null);
    expect(scrollServiceMock.observeScrollPosition).toHaveBeenCalledTimes(1);

    componentFixture.componentRef.setInput('data', EXAMPLE_FIXTURE);
    componentFixture.detectChanges();

    expect(venueImageServiceMock.setVenueId).toHaveBeenLastCalledWith(
      VENUE_IDS[85]
    );

    componentFixture.componentRef.setInput('data', {
      ...EXAMPLE_FIXTURE,
      teams: {
        ...EXAMPLE_FIXTURE.teams,
        home: { ...EXAMPLE_FIXTURE.teams.home, id: -1 },
      },
    });
    componentFixture.detectChanges();

    expect(venueImageServiceMock.setVenueId).toHaveBeenLastCalledWith(
      ALLIANZ_ARENA_ID
    );

    componentFixture.destroy();

    expect(scrollServiceMock.destroy).toHaveBeenCalledTimes(1);
  });

  it('omits the highlights section when no events are available', () => {
    const componentFixture = renderComponent(MatchHeaderComponent, {
      data: EXAMPLE_FIXTURE,
      highlights: [],
    });

    expect(
      componentFixture.nativeElement.querySelector('rs-match-highlights')
    ).toBeNull();
  });

  it('shows event highlights before the fixture score has caught up', () => {
    const componentFixture = renderComponent(MatchHeaderComponent, {
      data: {
        ...EXAMPLE_FIXTURE,
        goals: { home: 0, away: 0 },
        score: {
          ...EXAMPLE_FIXTURE.score,
          penalty: { home: null, away: null },
        },
      },
      highlights: [
        {
          time: { elapsed: 20, extra: null },
          team: { ...EXAMPLE_FIXTURE.teams.home, goals: 1 },
          player: { id: 1, name: 'Live scorer' },
          assist: { id: null, name: null },
          type: 'Goal',
          detail: 'Normal Goal',
          comments: '',
        },
      ],
    });

    expect(
      componentFixture.nativeElement.querySelector('rs-match-highlights')
    ).not.toBeNull();
  });

  it('shows the competition and translated round above the team header', () => {
    const componentFixture = renderComponent(MatchHeaderComponent, {
      data: null,
      highlights: null,
    });

    expect(
      componentFixture.nativeElement.querySelector(
        '.competition-label-placeholder'
      )
    ).not.toBeNull();

    componentFixture.componentRef.setInput('data', EXAMPLE_FIXTURE);
    componentFixture.detectChanges();

    expect(
      componentFixture.nativeElement.querySelector(
        '.competition-label-placeholder'
      )
    ).toBeNull();
    expect(
      componentFixture.nativeElement.querySelector('.competition-label')
        ?.textContent
    ).toContain('UEFA Champions League · Finale');
  });

  it('applies the background only when it is loaded and valid', () => {
    const componentFixture = renderComponent(MatchHeaderComponent, {
      data: null,
      highlights: null,
    });
    const backgroundElement = componentFixture.nativeElement.querySelector(
      '.background-wrapper'
    );

    expect(
      backgroundElement.classList.contains('background-wrapper--loaded')
    ).toBe(false);

    venueImageServiceMock.hasValidVenueBackground.set(true);
    venueImageServiceMock.venueBackgroundLoaded.set(true);
    componentFixture.detectChanges();

    expect(
      backgroundElement.classList.contains('background-wrapper--loaded')
    ).toBe(true);
  });
});
