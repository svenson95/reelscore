import {
  COMPETITION_ID,
  COMPETITION_ROUNDS,
  STATUS_VALUES_FINISHED,
  STATUS_VALUES_PLAYING,
} from '@reelscore-sdk/constants';
import type { CompetitionId } from '@reelscore-sdk/models';

import { FixturesController } from './fixtures.controller';
import { Fixtures } from './fixtures.model';

describe('FixturesController competition fixtures', () => {
  afterEach(() => jest.restoreAllMocks());

  it('includes live matches in the recent results query', async () => {
    const lean = jest.fn().mockResolvedValue([]);
    const sort = jest.fn().mockReturnValue({ lean });
    const find = jest
      .spyOn(Fixtures, 'find')
      .mockReturnValue({ sort } as never);

    await new FixturesController().competitionFixtures(
      'last',
      10 as CompetitionId,
      false
    );

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        $or: expect.arrayContaining([
          expect.objectContaining({
            'fixture.status.short': { $in: STATUS_VALUES_PLAYING },
          }),
        ]),
      })
    );
  });

  it('excludes live matches from the upcoming fixtures query', async () => {
    const lean = jest.fn().mockResolvedValue([]);
    const sort = jest.fn().mockReturnValue({ lean });
    const find = jest
      .spyOn(Fixtures, 'find')
      .mockReturnValue({ sort } as never);

    await new FixturesController().competitionFixtures(
      'next',
      10 as CompetitionId,
      false
    );

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        $and: expect.arrayContaining([
          expect.objectContaining({
            'fixture.status.short': {
              $nin: expect.arrayContaining(STATUS_VALUES_PLAYING),
            },
          }),
        ]),
      })
    );
  });

  it('loads only the latest three matchdays by default', async () => {
    const competitionId = 140 as CompetitionId;
    const seasonRounds = Object.values(
      COMPETITION_ROUNDS[2026]?.[competitionId] ?? {}
    );
    const selectedRound = seasonRounds[4];
    if (!selectedRound) throw new Error('Expected La Liga rounds for 2026');
    const expectedRounds = seasonRounds.slice(2, 5);

    const leanLatestRound = jest.fn().mockResolvedValue({
      league: { round: selectedRound },
    });
    const sortLatestRound = jest
      .fn()
      .mockReturnValue({ lean: leanLatestRound });
    jest
      .spyOn(Fixtures, 'findOne')
      .mockReturnValue({ sort: sortLatestRound } as never);

    const fixtures = [
      { league: { round: selectedRound } },
      { league: { round: expectedRounds[0] } },
    ];
    const lean = jest.fn().mockResolvedValue(fixtures as never);
    const sort = jest.fn().mockReturnValue({ lean });
    const find = jest
      .spyOn(Fixtures, 'find')
      .mockReturnValue({ sort } as never);

    const result = await new FixturesController().competitionFixtures(
      'last',
      competitionId,
      false
    );

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        'league.round': { $in: expectedRounds },
      })
    );
    expect(result.map((group) => group[0]?.league.round)).toEqual([
      selectedRound,
      expectedRounds[0],
    ]);
  });

  it('uses the three latest logical matchdays and keeps upcoming fixtures from their pending subdivisions', async () => {
    jest.useFakeTimers({ now: new Date('2026-10-10T12:00:00Z') });
    const competitionId = COMPETITION_ID.INTERNATIONAL_UEFA_NATIONS_LEAGUE;
    const findOneSort = jest.fn().mockReturnValue({
      lean: jest.fn().mockResolvedValue({ league: { round: 'League A - 4' } }),
    });
    jest
      .spyOn(Fixtures, 'findOne')
      .mockReturnValue({ sort: findOneSort } as never);
    jest.replaceProperty(COMPETITION_ROUNDS[2026], competitionId, {
      1: 'League C - 5',
      2: 'League B - 3',
      3: 'League A - 1',
      4: 'League B - 4',
      5: 'League A - 2',
      6: 'League A - 4',
      7: 'Group Stage - 4',
      8: 'Special Phase - 4',
    });
    jest
      .spyOn(Fixtures, 'distinct')
      .mockResolvedValue([
        'League D - 4',
        'League C - 2',
        'League A - 4',
        'Unknown Phase - 4',
      ]);

    const latestFixtures = [
      'League D - 4',
      'League A - 4',
      'League B - 3',
      'League C - 2',
    ].map((round) => ({ league: { round } }));
    const upcomingFixtures = [
      'League A - 4',
      'League B - 4',
      'League C - 5',
    ].map((round) => ({ league: { round } }));
    const lean = jest
      .fn()
      .mockResolvedValueOnce(latestFixtures)
      .mockResolvedValueOnce(upcomingFixtures);
    const sort = jest.fn().mockReturnValue({ lean });
    const find = jest
      .spyOn(Fixtures, 'find')
      .mockReturnValue({ sort } as never);

    try {
      const controller = new FixturesController();
      const latest = await controller.competitionFixtures(
        'last',
        competitionId,
        false
      );
      const upcoming = await controller.competitionFixtures(
        'next',
        competitionId,
        false
      );

      expect(find).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          'league.round': {
            $in: [
              'League A - 2',
              'League C - 2',
              'League B - 3',
              'League B - 4',
              'League A - 4',
              'League D - 4',
            ],
          },
          $or: expect.arrayContaining([
            { 'fixture.status.short': { $in: STATUS_VALUES_FINISHED } },
          ]),
        })
      );
      expect(find).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          'league.round': {
            $in: [
              'League C - 5',
              'League B - 3',
              'League A - 1',
              'League B - 4',
              'League A - 2',
              'League A - 4',
              'Group Stage - 4',
              'Special Phase - 4',
              'League D - 4',
              'League C - 2',
            ],
          },
          $and: expect.arrayContaining([
            {
              'fixture.status.short': {
                $nin: expect.arrayContaining(STATUS_VALUES_FINISHED),
              },
            },
            { 'fixture.date': { $gte: '2026-10-10T12:00:00.000Z' } },
          ]),
        })
      );
      expect(sort.mock.calls).toEqual([
        [{ 'fixture.date': -1 }],
        [{ 'fixture.date': 1 }],
      ]);
      expect(latest).toEqual(latestFixtures.map((fixture) => [fixture]));
      expect(upcoming).toEqual(upcomingFixtures.map((fixture) => [fixture]));
    } finally {
      jest.useRealTimers();
    }
  });

  it('loads every scheduled round when show-all is requested', async () => {
    const competitionId = 140 as CompetitionId;
    const seasonRounds = Object.values(
      COMPETITION_ROUNDS[2026]?.[competitionId] ?? {}
    );
    const selectedRound = seasonRounds[4];
    if (!selectedRound) throw new Error('Expected La Liga rounds for 2026');

    const leanLatestRound = jest.fn().mockResolvedValue({
      league: { round: selectedRound },
    });
    const sortLatestRound = jest
      .fn()
      .mockReturnValue({ lean: leanLatestRound });
    jest
      .spyOn(Fixtures, 'findOne')
      .mockReturnValue({ sort: sortLatestRound } as never);

    const fixtures = [
      { league: { round: selectedRound } },
      { league: { round: seasonRounds[3] } },
    ];
    const lean = jest.fn().mockResolvedValue(fixtures as never);
    const sort = jest.fn().mockReturnValue({ lean });
    const find = jest
      .spyOn(Fixtures, 'find')
      .mockReturnValue({ sort } as never);

    const result = await new FixturesController().competitionFixtures(
      'last',
      competitionId,
      true
    );

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        'league.round': { $in: seasonRounds },
      })
    );
    expect(result.map((group) => group[0]?.league.round)).toEqual([
      selectedRound,
      seasonRounds[3],
    ]);
  });

  it('loads and groups all upcoming rounds in single-group competitions', async () => {
    const competitionId = 140 as CompetitionId;
    const seasonRounds = Object.values(
      COMPETITION_ROUNDS[2026]?.[competitionId] ?? {}
    );
    const upcomingRounds = seasonRounds.slice(2, 5);
    const selectedRound = upcomingRounds[0];
    if (!selectedRound) throw new Error('Expected La Liga round 2 for 2026');

    const leanUpcomingRound = jest.fn().mockResolvedValue({
      league: { round: selectedRound },
    });
    const sortUpcomingRound = jest
      .fn()
      .mockReturnValue({ lean: leanUpcomingRound });
    jest
      .spyOn(Fixtures, 'findOne')
      .mockReturnValue({ sort: sortUpcomingRound } as never);

    const fixtures = upcomingRounds.map((round) => ({ league: { round } }));
    const lean = jest.fn().mockResolvedValue(fixtures as never);
    const sort = jest.fn().mockReturnValue({ lean });
    const find = jest
      .spyOn(Fixtures, 'find')
      .mockReturnValue({ sort } as never);

    const result = await new FixturesController().competitionFixtures(
      'next',
      competitionId,
      false
    );

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        'league.round': { $in: seasonRounds },
      })
    );
    expect(result).toEqual(fixtures.map((fixture) => [fixture]));
  });

  it('loads all group rounds for upcoming fixtures in the same matchday', async () => {
    const competitionId = 4 as CompetitionId;
    const seasonRounds = Object.values(
      COMPETITION_ROUNDS[2026]?.[competitionId] ?? {}
    );
    const selectedRound = seasonRounds.find((round) => round === 'Group A - 1');
    if (!selectedRound) throw new Error('Expected a grouped cup matchday');
    jest.spyOn(Fixtures, 'distinct').mockResolvedValue(seasonRounds);

    const leanUpcomingRound = jest.fn().mockResolvedValue({
      league: { round: selectedRound },
    });
    const sortUpcomingRound = jest
      .fn()
      .mockReturnValue({ lean: leanUpcomingRound });
    jest
      .spyOn(Fixtures, 'findOne')
      .mockReturnValue({ sort: sortUpcomingRound } as never);

    const lean = jest.fn().mockResolvedValue([]);
    const sort = jest.fn().mockReturnValue({ lean });
    const find = jest
      .spyOn(Fixtures, 'find')
      .mockReturnValue({ sort } as never);

    await new FixturesController().competitionFixtures(
      'next',
      competitionId,
      false
    );

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        'league.round': { $in: seasonRounds },
      })
    );
  });

  it('loads a selected result round when it is missing from the schedule', async () => {
    const competitionId = 140 as CompetitionId;
    const selectedRound = 'Unscheduled Round';
    const leanLatestRound = jest.fn().mockResolvedValue({
      league: { round: selectedRound },
    });
    const sortLatestRound = jest
      .fn()
      .mockReturnValue({ lean: leanLatestRound });
    jest
      .spyOn(Fixtures, 'findOne')
      .mockReturnValue({ sort: sortLatestRound } as never);

    const lean = jest.fn().mockResolvedValue([]);
    const sort = jest.fn().mockReturnValue({ lean });
    const find = jest
      .spyOn(Fixtures, 'find')
      .mockReturnValue({ sort } as never);

    await new FixturesController().competitionFixtures(
      'last',
      competitionId,
      false
    );

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        'league.round': { $in: [selectedRound] },
      })
    );
  });
});

describe('FixturesController team fixtures', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['last', -1, '$or'],
    ['next', 1, '$and'],
  ] as const)(
    'loads %s matches for either side across competitions',
    async (type, direction, resultOperator) => {
      const fixtures = [{ fixture: { id: 1 } }, { fixture: { id: 2 } }];
      const exec = jest.fn().mockResolvedValue(fixtures);
      const lean = jest.fn().mockReturnValue({ exec });
      const limit = jest.fn().mockReturnValue({ lean });
      const sort = jest.fn().mockReturnValue({ limit });
      const find = jest
        .spyOn(Fixtures, 'find')
        .mockReturnValue({ sort } as never);

      await expect(
        new FixturesController().getByTeam(157, type)
      ).resolves.toEqual(fixtures);

      expect(find).toHaveBeenCalledWith({
        'league.id': { $in: Object.values(COMPETITION_ID) },
        $or: [{ 'teams.home.id': 157 }, { 'teams.away.id': 157 }],
        $and: [{ [resultOperator]: expect.any(Array) }],
      });
      expect(sort).toHaveBeenCalledWith({
        'fixture.timestamp': direction,
        'fixture.id': 1,
      });
      expect(limit).toHaveBeenCalledWith(30);
    }
  );
});
