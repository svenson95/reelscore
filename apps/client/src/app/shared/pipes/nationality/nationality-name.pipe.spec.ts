import { NationalityNamePipe } from './nationality-name.pipe';

describe('NationalityNamePipe', () => {
  const pipe = new NationalityNamePipe();

  it('translates known API nationality names', () => {
    expect(pipe.transform('Germany')).toBe('Deutschland');
  });

  it('preserves unknown names and handles missing values', () => {
    expect(pipe.transform('Norway')).toBe('Norway');
    expect(pipe.transform(null)).toBe('');
  });
});
