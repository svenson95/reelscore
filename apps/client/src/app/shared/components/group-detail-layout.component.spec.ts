import { TestBed } from '@angular/core/testing';

import { GroupDetailLayoutComponent } from './group-detail-layout.component';

describe('GroupDetailLayoutComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GroupDetailLayoutComponent],
    }).compileComponents();
  });

  const createComponent = (
    headerLoading: boolean,
    logo = '/competition.png'
  ) => {
    const fixture = TestBed.createComponent(GroupDetailLayoutComponent);

    fixture.componentRef.setInput('title', 'Champions League');
    fixture.componentRef.setInput('headerLoading', headerLoading);
    fixture.componentRef.setInput('logo', logo);
    fixture.componentRef.setInput('navigationLabel', 'Competition navigation');
    fixture.componentRef.setInput('tabs', []);
    fixture.detectChanges();

    return fixture;
  };

  it('animates the logo wrapper while details and the image are loading', () => {
    const fixture = createComponent(true);
    const wrapper = fixture.nativeElement.querySelector('.image-wrapper');
    const image = fixture.nativeElement.querySelector(
      'rs-responsive-image img'
    );

    expect(wrapper.classList).toContain('rs-skeleton');
    expect(wrapper.classList).toContain('header-loading');
    expect(image).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('.missing-image-placeholder')
    ).toBeNull();

    image.dispatchEvent(new Event('load'));
    fixture.detectChanges();

    expect(wrapper.classList).toContain('rs-skeleton');

    fixture.componentRef.setInput('headerLoading', false);
    fixture.detectChanges();

    expect(wrapper.classList).not.toContain('rs-skeleton');
    expect(wrapper.classList).not.toContain('header-loading');
  });

  it('shows the shield when no competition logo is available', () => {
    const fixture = createComponent(false, '');

    expect(
      fixture.nativeElement.querySelector('rs-responsive-image img')
    ).toBeNull();
    expect(
      fixture.nativeElement.querySelector('.missing-image-placeholder')
    ).not.toBeNull();
    expect(
      fixture.nativeElement
        .querySelector('.image-wrapper')
        .classList.contains('rs-skeleton')
    ).toBe(false);
  });
});
