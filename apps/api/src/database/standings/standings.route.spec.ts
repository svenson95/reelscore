import express from 'express';
import request from 'supertest';

import { StandingsController } from './standings.controller';
import { standings } from './standings.route';

const mockGetByCompetitionAndDate = jest.fn();
const mockGetTopFive = jest.fn();
const mockGetFixtureStandings = jest.fn();

jest.mock('./standings.controller', () => ({
  StandingsController: jest.fn().mockImplementation(() => ({
    getByCompetitionAndDate: mockGetByCompetitionAndDate,
    getTopFive: mockGetTopFive,
    getFixtureStandings: mockGetFixtureStandings,
  })),
}));

const app = express();
app.use(standings);

describe('Standings routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetByCompetitionAndDate.mockResolvedValue(null);
    mockGetTopFive.mockResolvedValue([]);
    mockGetFixtureStandings.mockResolvedValue(null);
  });

  it('rejects standings-by-id requests without a date', async () => {
    await request(app)
      .get('/standings-by-id')
      .query({ competition: '39' })
      .expect(400)
      .expect({ message: 'Invalid date query parameter' });

    expect(StandingsController).not.toHaveBeenCalled();
  });

  it('loads standings-by-id when the date is valid', async () => {
    await request(app)
      .get('/standings-by-id')
      .query({ competition: '39', date: '2026-10-03' })
      .expect(200)
      .expect('null');

    expect(StandingsController).toHaveBeenCalledTimes(1);
  });

  it('rejects start-top-five requests without a date', async () => {
    await request(app)
      .get('/start-top-five')
      .expect(400)
      .expect({ message: 'Invalid date query parameter' });

    expect(StandingsController).not.toHaveBeenCalled();
  });

  it('loads the weekly top five when the date is valid', async () => {
    const response = await request(app)
      .get('/start-top-five')
      .query({ date: '2026-10-03' })
      .expect(200);

    expect(response.body).toEqual([[], [], [], [], [], [], []]);
    expect(StandingsController).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['/standings-by-id', mockGetByCompetitionAndDate],
    ['/start-top-five', mockGetTopFive],
    ['/match-standings', mockGetFixtureStandings],
  ] as const)(
    'passes unexpected errors from %s to the error handler',
    async (path, loadStandings) => {
      loadStandings.mockRejectedValueOnce(new Error('Database unavailable'));

      await request(app)
        .get(path)
        .query({ competition: '39', date: '2026-10-03', teamIds: '1,2' })
        .expect(500);
    }
  );

  it.each([{ date: '2026-10-03' }, { teamIds: '1,2' }])(
    'rejects match-standings requests with missing query fields',
    async (query) => {
      await request(app)
        .get('/match-standings')
        .query(query)
        .expect(400)
        .expect({ message: 'Invalid query parameters' });

      expect(StandingsController).not.toHaveBeenCalled();
    }
  );

  it('loads match standings when team IDs and date are valid', async () => {
    await request(app)
      .get('/match-standings')
      .query({ teamIds: '1,2', competition: '39', date: '2026-10-03' })
      .expect(200)
      .expect('null');

    expect(StandingsController).toHaveBeenCalledTimes(1);
  });
});
