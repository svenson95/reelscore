import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import {
  EXAMPLE_FIXTURE,
  readElementText,
  renderComponent,
} from '@testing/client';

import { MatchInfoTeamComponent } from './match-info-team.component';

describe('MatchInfoTeamComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MatchInfoTeamComponent],
      providers: [provideRouter([])],
    });
  });

  it('replaces loading placeholders with the team name and accessible logo, and resets on removal', () => {
    const componentFixture = renderComponent(MatchInfoTeamComponent, {
      team: null,
    });

    expect(
      componentFixture.nativeElement.querySelectorAll('.rs-skeleton')
    ).toHaveLength(3);
    expect(
      componentFixture.nativeElement.querySelectorAll(
        '.team-name-placeholder-line'
      )
    ).toHaveLength(2);

    componentFixture.componentRef.setInput('team', EXAMPLE_FIXTURE.teams.away);
    componentFixture.detectChanges();

    expect(readElementText(componentFixture.nativeElement)).toContain(
      'Arsenal'
    );
    expect(
      componentFixture.nativeElement.querySelector('a').getAttribute('href')
    ).toBe('/team/42');
    expect(componentFixture.nativeElement.querySelector('img').alt).toBe(
      'Arsenal logo'
    );
    expect(
      componentFixture.nativeElement.querySelector('img').getAttribute('src')
    ).toContain('42');
    expect(
      componentFixture.nativeElement.querySelector('.rs-skeleton')
    ).toBeNull();

    componentFixture.componentRef.setInput('team', null);
    componentFixture.detectChanges();

    expect(
      componentFixture.nativeElement.querySelectorAll('.rs-skeleton')
    ).toHaveLength(3);
  });
});
