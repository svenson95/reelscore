import { Component, input, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import type {
  CompetitionUrl,
  ExtendedFixtureDTO,
  FixtureHighlights,
  FixtureId,
  GetFixtureDTO,
} from '@reelscore-sdk/models';

import { EXAMPLE_FIXTURE } from '@testing/client';

import { SeoService } from '@app/core';
import { shortTeamName } from '@app/shared';

import {
  MatchDetailsComponent,
  MatchHeaderComponent,
  PageHeaderComponent,
} from './components';
import {
  MatchRealtimeService,
  MatchRefreshService,
  SERVICE_PROVIDERS,
} from './data-access';
import { STORE_PROVIDERS } from './state';

import { MatchFacade } from './match.facade';
import { MatchPage } from './match.page';

@Component({
  selector: 'div[rs-page-header]',
  template: '',
})
class PageHeaderStubComponent {}

@Component({
  selector: 'section[rs-match-header]',
  template: '',
})
class MatchHeaderStubComponent {
  readonly fixtureId = input.required<FixtureId>();
  readonly data = input.required<ExtendedFixtureDTO | null>();
  readonly highlights = input.required<FixtureHighlights | null>();
}

@Component({
  selector: 'section[rs-match-details]',
  template: '',
})
class MatchDetailsStubComponent {
  readonly forceLoading = input(false);
}

describe('MatchPage', () => {
  let componentFixture: ComponentFixture<MatchPage>;

  const fixture = signal<GetFixtureDTO | null>(null);
  const data = signal<ExtendedFixtureDTO | null>(null);
  const error = signal<string | null>(null);

  const facadeMock = {
    fixture,
    data,
    error,
    loadFixture: jest.fn<void, [FixtureId]>(),
    loadFixtureFromList: jest.fn<void, [ExtendedFixtureDTO]>(),
    handleInvalidUrl: jest.fn<void, [CompetitionUrl]>(),
  };
  const seoServiceMock = {
    setTitle: jest.fn<void, [string | null | undefined]>(),
  };

  const refreshServiceMock = {
    init: jest.fn<void, [FixtureId]>(),
    destroy: jest.fn<void, []>(),
  };

  const unregisterRealtime = jest.fn<void, []>();

  const matchRealtimeServiceMock = {
    register: jest.fn<() => void, [FixtureId]>(() => unregisterRealtime),
  };

  beforeEach(async () => {
    fixture.set(null);
    data.set(null);
    error.set(null);
    window.history.replaceState({}, '', window.location.href);
    jest.clearAllMocks();

    await TestBed.configureTestingModule({
      imports: [MatchPage],
    })
      .overrideComponent(MatchPage, {
        remove: {
          imports: [
            PageHeaderComponent,
            MatchHeaderComponent,
            MatchDetailsComponent,
          ],
          providers: [MatchFacade, ...SERVICE_PROVIDERS, ...STORE_PROVIDERS],
        },
        add: {
          imports: [
            PageHeaderStubComponent,
            MatchHeaderStubComponent,
            MatchDetailsStubComponent,
          ],
          providers: [
            { provide: MatchFacade, useValue: facadeMock },
            { provide: SeoService, useValue: seoServiceMock },
            { provide: MatchRefreshService, useValue: refreshServiceMock },
            {
              provide: MatchRealtimeService,
              useValue: matchRealtimeServiceMock,
            },
          ],
        },
      })
      .compileComponents();
  });

  const createComponent = ({
    fixtureId = EXAMPLE_FIXTURE.fixture.id,
    competitionUrl = 'champions-league',
  }: {
    fixtureId?: FixtureId;
    competitionUrl?: CompetitionUrl;
  } = {}): ComponentFixture<MatchPage> => {
    componentFixture = TestBed.createComponent(MatchPage);
    componentFixture.componentRef.setInput('fixtureId', fixtureId);
    componentFixture.componentRef.setInput('competitionUrl', competitionUrl);
    componentFixture.detectChanges();

    return componentFixture;
  };

  it('should render only the error state when loading failed', () => {
    error.set('Request failed');

    const view = createComponent();

    expect(view.nativeElement.textContent).toContain(
      'Es ist ein Fehler aufgetreten.'
    );
    expect(view.nativeElement.querySelector('div[rs-page-header]')).toBeNull();
    expect(
      view.nativeElement.querySelector('section[rs-match-header]')
    ).toBeNull();
    expect(
      view.nativeElement.querySelector('section[rs-match-details]')
    ).toBeNull();
  });

  it('should pass fixture data and highlights to the match header', () => {
    const highlights: FixtureHighlights = [];
    const getFixture: GetFixtureDTO = {
      data: EXAMPLE_FIXTURE,
      highlights,
    };
    fixture.set(getFixture);
    data.set(EXAMPLE_FIXTURE);

    const view = createComponent();
    const header = view.debugElement.query(
      By.directive(MatchHeaderStubComponent)
    ).componentInstance as MatchHeaderStubComponent;

    expect(header.data()).toBe(EXAMPLE_FIXTURE);
    expect(header.highlights()).toBe(highlights);
  });

  it('keeps the previous title while a new fixture loads, then updates it', () => {
    fixture.set({ data: EXAMPLE_FIXTURE, highlights: [] });

    const view = createComponent({
      fixtureId: String(EXAMPLE_FIXTURE.fixture.id),
    });

    const expectedTitle = `${shortTeamName(
      EXAMPLE_FIXTURE.teams.home.name
    )} vs ${shortTeamName(EXAMPLE_FIXTURE.teams.away.name)}`;

    expect(seoServiceMock.setTitle).toHaveBeenCalledWith(expectedTitle);

    view.componentRef.setInput('fixtureId', 84);
    view.detectChanges();

    expect(seoServiceMock.setTitle).toHaveBeenLastCalledWith(expectedTitle);
    expect(seoServiceMock.setTitle).toHaveBeenCalledTimes(1);

    fixture.set({
      data: {
        ...EXAMPLE_FIXTURE,
        fixture: { ...EXAMPLE_FIXTURE.fixture, id: 84 },
        teams: {
          home: { ...EXAMPLE_FIXTURE.teams.home, name: 'Arsenal' },
          away: { ...EXAMPLE_FIXTURE.teams.away, name: 'Chelsea' },
        },
      },
      highlights: [],
    });
    view.detectChanges();

    expect(seoServiceMock.setTitle).toHaveBeenLastCalledWith(
      'Arsenal vs Chelsea'
    );
    expect(seoServiceMock.setTitle).toHaveBeenCalledTimes(2);
  });

  it('should preload fixture data when the route ID is a string', () => {
    window.history.replaceState(
      { preloadedFixture: EXAMPLE_FIXTURE },
      '',
      window.location.href
    );

    createComponent({ fixtureId: String(EXAMPLE_FIXTURE.fixture.id) });

    expect(facadeMock.loadFixtureFromList).toHaveBeenCalledWith(
      EXAMPLE_FIXTURE
    );
    expect(facadeMock.loadFixture).not.toHaveBeenCalled();
  });

  it('should fetch fixture details when opened without navigation state', () => {
    createComponent({ fixtureId: EXAMPLE_FIXTURE.fixture.id });

    expect(facadeMock.loadFixture).toHaveBeenCalledWith(
      EXAMPLE_FIXTURE.fixture.id
    );
    expect(facadeMock.loadFixtureFromList).not.toHaveBeenCalled();
  });

  it('should clean up updates before registering a changed fixture', () => {
    const view = createComponent({ fixtureId: 42 });

    view.componentRef.setInput('fixtureId', 84);
    view.detectChanges();

    expect(refreshServiceMock.destroy).toHaveBeenCalledTimes(1);
    expect(unregisterRealtime).toHaveBeenCalledTimes(1);
    expect(refreshServiceMock.init).toHaveBeenNthCalledWith(2, 84);
    expect(matchRealtimeServiceMock.register).toHaveBeenNthCalledWith(2, 84);
    expect(facadeMock.loadFixture).toHaveBeenNthCalledWith(2, 84);
    expect(facadeMock.handleInvalidUrl).toHaveBeenCalledWith(
      'champions-league'
    );
  });

  it('should clean up refresh and realtime updates on destroy', () => {
    const view = createComponent();

    view.destroy();

    expect(refreshServiceMock.destroy).toHaveBeenCalledTimes(1);
    expect(unregisterRealtime).toHaveBeenCalledTimes(1);
  });
});
