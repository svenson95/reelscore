import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import type { LineupDTO } from '@reelscore-sdk/models';

import { LineupColorsDirective } from './lineup-colors.directive';

@Component({
  imports: [LineupColorsDirective],
  template: `<span [rsLineupColors]="colors()" [position]="position()"></span>`,
})
class TestHostComponent {
  readonly colors = signal<LineupDTO['team']['colors']>(null);
  readonly position = signal<string | null>('D');
}

describe('LineupColorsDirective', () => {
  it('uses player colors and switches to goalkeeper colors when the position changes', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    const marker: HTMLElement = fixture.nativeElement.querySelector('span');
    fixture.componentInstance.colors.set({
      player: { primary: 'fFDA27', number: '#000000', border: ' 123456 ' },
      goalkeeper: { primary: '4525ff', number: '222226', border: 'abcdef' },
    });
    fixture.detectChanges();

    expect(marker.style.getPropertyValue('--kit-primary')).toBe('#fFDA27');
    expect(marker.style.getPropertyValue('--kit-number')).toBe('#000000');
    expect(marker.style.getPropertyValue('--kit-border')).toBe('#123456');

    fixture.componentInstance.position.set(' g ');
    fixture.detectChanges();

    expect(marker.style.getPropertyValue('--kit-primary')).toBe('#4525ff');
    expect(marker.style.getPropertyValue('--kit-number')).toBe('#222226');
    expect(marker.style.getPropertyValue('--kit-border')).toBe('#abcdef');

    fixture.componentInstance.position.set('GK');
    fixture.detectChanges();
    expect(marker.style.getPropertyValue('--kit-primary')).toBe('#4525ff');

    fixture.componentInstance.position.set(null);
    fixture.detectChanges();
    expect(marker.style.getPropertyValue('--kit-primary')).toBe('#fFDA27');
  });

  it('removes invalid or missing color values so stylesheet defaults can apply', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    const marker: HTMLElement = fixture.nativeElement.querySelector('span');
    const validColors = {
      primary: 'ffda27',
      number: '000000',
      border: 'ffda27',
    };
    fixture.componentInstance.colors.set({
      player: validColors,
      goalkeeper: validColors,
    });
    fixture.detectChanges();
    expect(marker.style.getPropertyValue('--kit-primary')).toBe('#ffda27');

    fixture.componentInstance.colors.set({
      player: { primary: 'red', number: '', border: null },
      goalkeeper: validColors,
    });
    fixture.detectChanges();

    expect(marker.style.getPropertyValue('--kit-primary')).toBe('');
    expect(marker.style.getPropertyValue('--kit-number')).toBe('');
    expect(marker.style.getPropertyValue('--kit-border')).toBe('');

    fixture.componentInstance.position.set('G');
    fixture.detectChanges();
    expect(marker.style.getPropertyValue('--kit-primary')).toBe('#ffda27');

    fixture.componentInstance.colors.set(null);
    fixture.detectChanges();

    expect(marker.style.getPropertyValue('--kit-primary')).toBe('');
    expect(marker.style.getPropertyValue('--kit-number')).toBe('');
    expect(marker.style.getPropertyValue('--kit-border')).toBe('');
  });
});
