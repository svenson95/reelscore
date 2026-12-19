import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { EXAMPLE_FIXTURE } from '@testing/client';

import { ThemeService } from '../../data-access';
import { SELECT_COMPETITION_DATA_FLAT } from '../../utils/select-league.constant';

import { FixtureGroupComponent } from './fixture-group.component';
import { FixtureListComponent } from './fixture-list.component';

describe('FixtureGroupComponent', () => {
  let fixture: ComponentFixture<FixtureGroupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FixtureGroupComponent],
      providers: [
        provideRouter([]),
        { provide: ThemeService, useValue: { isSystemDark: () => false } },
      ],
    })
      .overrideComponent(FixtureListComponent, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(FixtureGroupComponent);
  });

  it('links the competition name to its competition page when shown', () => {
    const competition = SELECT_COMPETITION_DATA_FLAT.find(
      ({ id }) => id === EXAMPLE_FIXTURE.league.id
    );
    if (!competition) throw new Error('Expected fixture competition');

    fixture.componentRef.setInput('fixtures', [EXAMPLE_FIXTURE]);
    fixture.componentRef.setInput('showCompetitionName', true);
    fixture.detectChanges();

    const link = fixture.nativeElement.querySelector(
      '.round a'
    ) as HTMLAnchorElement;
    expect(link.textContent?.trim()).toBe(EXAMPLE_FIXTURE.league.name);
    expect(link.getAttribute('href')).toBe(`/competition/${competition.url}`);
  });

  it('links to the home page when the competition is unknown', () => {
    fixture.componentRef.setInput('fixtures', [
      {
        ...EXAMPLE_FIXTURE,
        league: { ...EXAMPLE_FIXTURE.league, id: -1 },
      },
    ]);
    fixture.componentRef.setInput('showCompetitionName', true);
    fixture.detectChanges();

    const link = fixture.nativeElement.querySelector(
      '.round a'
    ) as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('/');
  });
});
