import { TestBed } from '@angular/core/testing';
import { MatMenuTrigger } from '@angular/material/menu';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';

import { EXAMPLE_FIXTURE } from '@testing/client';

import { SearchComponent } from './search.component';

describe('SearchComponent', () => {
  it('navigates to the selected team after closing the search menu', () => {
    TestBed.configureTestingModule({
      imports: [SearchComponent],
      providers: [provideRouter([])],
    });

    const fixture = TestBed.createComponent(SearchComponent);
    fixture.detectChanges();

    const trigger = fixture.debugElement
      .query(By.directive(MatMenuTrigger))
      .injector.get(MatMenuTrigger);
    const closeMenu = jest.spyOn(trigger, 'closeMenu');
    const navigate = jest
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);
    const team = EXAMPLE_FIXTURE.teams.home;

    fixture.componentInstance.navigateAfterMenuClose(
      { id: String(team.id), type: 'teams', data: { team } },
      trigger
    );

    expect(closeMenu).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();

    trigger.menuClosed.emit();

    expect(navigate).toHaveBeenCalledWith(['/team', String(team.id)]);
  });
});
