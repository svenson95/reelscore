import {
  getTeamGameScorers,
  getTeamGoalStreakFlag,
} from '@reelscore-sdk/helpers';
import type { EventDTO, ExtendedFixtureDTO } from '@reelscore-sdk/models';

import {
  FixtureEventsService,
  FixtureService,
  FixturesService,
} from '../database';
import { FixturesController } from '../database/fixtures/fixtures.controller';
import { Fixtures } from '../database/fixtures/fixtures.model';

import { FixtureAnalysesController } from './fixture-analyses.controller';

jest.mock('../database', () => ({
  FixtureEventsService: jest.fn(),
  FixtureService: jest.fn(),
  FixturesService: jest.fn(),
}));

jest.mock('../database/fixtures/fixtures.model', () => ({
  Fixtures: { find: jest.fn() },
}));

const target = {
  fixture: { id: 42, status: { short: 'NS' } },
  teams: { home: { id: 1 }, away: { id: 2 } },
};

const goal: EventDTO = {
  time: { elapsed: 15, extra: null },
  team: { id: 1, name: 'Home', logo: '', goals: 1 },
  player: { id: 23, name: 'Ada' },
  assist: { id: null, name: null },
  type: 'Goal',
  detail: 'Normal Goal',
  comments: null,
};

const date = '2026-12-14';

it.each([
  { previousStatus: 'FT', storedFlag: true },
  { previousStatus: 'NS', storedFlag: false },
] as const)(
  'MATCH agrees with the Overview flag when the latest predecessor is $previousStatus',
  async ({ previousStatus, storedFlag }) => {
    const events = [[goal], [goal], [goal], [], []];
    const homeGames = events.map((_, index) => ({
      fixture: {
        id: index + 1,
        status: { short: index === 0 ? previousStatus : 'FT' },
      },
    }));
    const hasTopScorer = {
      home:
        previousStatus === 'FT'
          ? getTeamGoalStreakFlag(
              events.map((game) => getTeamGameScorers(game, 1))
            )
          : false,
    };
    const fixture = { ...target, hasTopScorer };
    const findEvents = jest.fn(async (id: string) => ({
      response: events[Number(id) - 1],
    }));
    jest.mocked(FixtureService).mockImplementation(
      () =>
        ({
          findById: jest.fn().mockResolvedValue(fixture),
        } as unknown as FixtureService)
    );
    jest.mocked(FixtureEventsService).mockImplementation(
      () =>
        ({
          findById: findEvents,
        } as unknown as FixtureEventsService)
    );
    jest.mocked(FixturesService).mockImplementation(
      () =>
        ({
          findByFixtureAndTeamType: jest.fn(
            async (_fixture: ExtendedFixtureDTO, team: string, limit: number) =>
              team === 'home' && limit === 5 ? homeGames : []
          ),
        } as unknown as FixturesService)
    );

    const findByDateQuery = {
      sort: jest.fn().mockReturnThis(),
      lean: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([fixture]),
    };
    (Fixtures.find as jest.Mock).mockReturnValue(findByDateQuery);

    const analyses = await new FixtureAnalysesController().getAnalyses(42);
    const [overview] = await new FixturesController().getByDate(date);

    expect(Fixtures.find).toHaveBeenCalledWith({
      'fixture.timestamp': {
        $gte: expect.any(Number),
        $lt: expect.any(Number),
      },
    });
    expect(overview.fixture.id).toBe(42);
    expect(overview.hasTopScorer?.home).toBe(storedFlag);
    expect(analyses.playersWithStreak.home.length > 0).toBe(storedFlag);
    expect(analyses.playersWithStreak.away).toEqual([]);
    expect(findEvents).toHaveBeenCalledTimes(storedFlag ? 5 : 0);
  }
);
