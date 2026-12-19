import { NationalityFlagPipe } from './nationality-flag.pipe';

describe('NationalityFlagPipe', () => {
  const pipe = new NationalityFlagPipe();

  it('returns the flag URL for a known nationality', () => {
    expect(pipe.transform('Norway')).toBe(
      'https://media.api-sports.io/flags/no.svg'
    );
  });

  it('returns an empty URL for a missing nationality', () => {
    expect(pipe.transform(null)).toBe('');
  });
});
