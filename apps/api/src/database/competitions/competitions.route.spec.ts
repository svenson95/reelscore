import express from 'express';
import request from 'supertest';

import { Competitions } from './competitions.model';
import { competitions } from './competitions.route';

const app = express();
app.use('/competitions', competitions);

describe('GET /competitions/by-id', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([{ country: { name: 'Germany' }, seasons: [{ year: 2026 }] }, null])(
    'returns the stored competition details or null',
    async (details) => {
      const exec = jest.fn().mockResolvedValue(details);
      const lean = jest.fn().mockReturnValue({ exec });
      const select = jest.fn().mockReturnValue({ lean });
      const find = jest
        .spyOn(Competitions, 'findOne')
        .mockReturnValue({ select } as never);

      const response = await request(app)
        .get('/competitions/by-id?competition=78')
        .expect(200);

      expect(find).toHaveBeenCalledWith({ 'league.id': 78 });
      expect(response.body).toEqual(details);
    }
  );

  it.each(['', '?competition=1.5', '?competition=9007199254740992'])(
    'rejects invalid competition IDs before querying storage (%s)',
    async (query) => {
      const find = jest.spyOn(Competitions, 'findOne');

      await request(app)
        .get('/competitions/by-id' + query)
        .expect(400);

      expect(find).not.toHaveBeenCalled();
    }
  );

  it('returns a server error if storage is unavailable', async () => {
    const exec = jest.fn().mockRejectedValue(new Error('Lookup failed'));
    const lean = jest.fn().mockReturnValue({ exec });
    const select = jest.fn().mockReturnValue({ lean });
    jest.spyOn(Competitions, 'findOne').mockReturnValue({ select } as never);

    await request(app).get('/competitions/by-id?competition=78').expect(500);
  });
});
