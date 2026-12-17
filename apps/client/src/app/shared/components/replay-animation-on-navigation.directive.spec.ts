import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { NavigationEnd, Router } from '@angular/router';

import { Subject } from 'rxjs';

import { ReplayAnimationOnNavigationDirective } from './replay-animation-on-navigation.directive';

@Component({
  standalone: true,
  imports: [ReplayAnimationOnNavigationDirective],
  template: `
    <div class="animate-fade-in" rsReplayAnimationOnNavigation></div>
    <div
      class="groups-entering"
      rsReplayAnimationOnNavigation="groups-entering"
    ></div>
  `,
})
class TestHostComponent {}

describe('ReplayAnimationOnNavigationDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let routerEvents: Subject<unknown>;
  let animationFrameCallbacks: FrameRequestCallback[];

  beforeEach(() => {
    routerEvents = new Subject();
    animationFrameCallbacks = [];

    TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [
        { provide: Router, useValue: { events: routerEvents.asObservable() } },
      ],
    });

    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('restarts an active animation after navigation', () => {
    jest
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        return animationFrameCallbacks.push(callback);
      });

    const element = fixture.nativeElement.querySelector(
      '.animate-fade-in'
    ) as HTMLElement;

    routerEvents.next(new NavigationEnd(1, '/before', '/after'));

    expect(element.classList.contains('animate-fade-in')).toBe(false);
    const group = fixture.nativeElement.querySelector(
      'div + div'
    ) as HTMLElement;
    expect(group.classList.contains('groups-entering')).toBe(false);
    expect(animationFrameCallbacks).toHaveLength(2);

    for (const callback of animationFrameCallbacks) callback(0);

    expect(group.classList.contains('groups-entering')).toBe(true);

    expect(element.classList.contains('animate-fade-in')).toBe(true);
  });
});
