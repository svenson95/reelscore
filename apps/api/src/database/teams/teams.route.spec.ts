import express from 'express';
import request from 'supertest';

import { Teams } from './teams.model';
import { teams } from './teams.route';

const app = express();
app.use('/teams', teams);

describe('GET /teams/by-id', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    {
      team: {
        id: 162,
        name: 'Werder Bremen',
        country: 'Germany',
        founded: 1899,
      },
      venue: { name: 'wohninvest WESERSTADION', capacity: 42358 },
    },
    null,
  ])(
    'returns the team from storage or null for a missing ID',
    async (document) => {
      const exec = jest.fn().mockResolvedValue(document);
      const lean = jest.fn().mockReturnValue({ exec });
      const find = jest
        .spyOn(Teams, 'findOne')
        .mockReturnValue({ lean } as never);

      const response = await request(app)
        .get('/teams/by-id?team=162')
        .expect(200);

      expect(response.body).toEqual(document);
      expect(find).toHaveBeenCalledWith({ 'team.id': 162 });
    }
  );

  it('rejects invalid IDs without a database lookup', async () => {
    const find = jest.spyOn(Teams, 'findOne');

    await request(app).get('/teams/by-id?team=1.5').expect(400);

    expect(find).not.toHaveBeenCalled();
  });

  it('forwards lookup errors to Express', async () => {
    jest.spyOn(Teams, 'findOne').mockImplementation(() => {
      throw new Error('Lookup failed');
    });

    await request(app).get('/teams/by-id?team=162').expect(500);
  });
});
