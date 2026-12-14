import { STATUS_VALUES_FINISHED } from '@reelscore-sdk/constants';
import {
  getPlayersWithGoalStreak,
  getTeamGameScorers,
  GOAL_STREAK_FIXTURE_LIMIT,
  type GoalScorer,
} from '@reelscore-sdk/helpers';
import type {
  AnalysesDTO,
  ExtendedFixtureDTO,
  FixtureDTO,
  FixtureHomeOrAwayStrong,
  FixtureId,
  FixtureIdParameter,
  TeamId,
} from '@reelscore-sdk/models';

import {
  FixtureEventsService,
  FixtureService,
  FixturesService,
} from '../database';

type GoalScorersByGame = (GoalScorer[] | undefined)[];

export class FixtureAnalysesController {
  private readonly fixtureService = new FixtureService();
  private readonly fixturesService = new FixturesService();
  private readonly eventsService = new FixtureEventsService();

  async getAnalyses(fixtureId: FixtureId): Promise<AnalysesDTO> {
    const fixture = await this.fixtureService.findById(fixtureId);
    if (!fixture) {
      throw new Error(`Fixture with id ${fixtureId} not found`);
    }

    const [homeScorersByGame, awayScorersByGame] = await Promise.all([
      this.getTeamScorersByGame(fixture, 'home'),
      this.getTeamScorersByGame(fixture, 'away'),
    ]);
    const playersWithStreak = {
      home: getPlayersWithGoalStreak(homeScorersByGame),
      away: getPlayersWithGoalStreak(awayScorersByGame),
    };
    const homeOrAwayStrong = await this.getHomeOrAwayStrong(fixture);

    return { playersWithStreak, homeOrAwayStrong };
  }

  private async getTeamScorersByGame(
    fixture: ExtendedFixtureDTO,
    team: 'home' | 'away'
  ): Promise<GoalScorersByGame> {
    const games = await this.fixturesService.findByFixtureAndTeamType(
      fixture,
      team,
      GOAL_STREAK_FIXTURE_LIMIT
    );
    const hasUnfinishedGame = games.some(
      ({ fixture }) => !STATUS_VALUES_FINISHED.includes(fixture.status?.short)
    );
    if (hasUnfinishedGame) return [];

    const teamId = fixture.teams[team].id;

    return Promise.all(
      games.map(async (game) => {
        const id: FixtureIdParameter = String(game.fixture.id);
        const events = await this.eventsService.findById(id);
        return getTeamGameScorers(events?.response, teamId);
      })
    );
  }

  private async getHomeOrAwayStrong(
    fixture: ExtendedFixtureDTO
  ): Promise<FixtureHomeOrAwayStrong | null> {
    const home = await this.getHomeOrAwayStrongForTeam('home', fixture);
    const away = await this.getHomeOrAwayStrongForTeam('away', fixture);

    if (home === null || away === null) return null;

    return { home, away };
  }

  private async getHomeOrAwayStrongForTeam(
    type: 'home' | 'away',
    fixture: ExtendedFixtureDTO
  ): Promise<boolean | null> {
    const teamId = fixture.teams[type].id;

    const games = await this.fixturesService.findByFixtureAndTeamType(
      fixture,
      type,
      40
    );

    const relevantGames = games.filter((game) => {
      const isRelevantSideGame = game.teams[type].id === teamId;
      const hasResult = game.goals.home !== null && game.goals.away !== null;

      return isRelevantSideGame && hasResult;
    });

    if (relevantGames.length === 0) return null;

    const wins = relevantGames.filter((game) =>
      this.hasTeamWonGame(game, teamId)
    ).length;

    const winPercentage = wins / relevantGames.length;
    const HOME_STRONG_FACTOR = 0.6;
    const AWAY_STRONG_FACTOR = 0.4;
    const winFactor = type === 'home' ? HOME_STRONG_FACTOR : AWAY_STRONG_FACTOR;

    return winPercentage > winFactor;
  }

  private hasTeamWonGame(game: FixtureDTO, teamId: TeamId): boolean | null {
    const { home, away } = game.teams;
    const { home: homeGoals, away: awayGoals } = game.goals;
    if (homeGoals === null || awayGoals === null) {
      throw new Error('fixture should have goals');
    }

    if (home.id === teamId) return homeGoals > awayGoals;
    if (away.id === teamId) return awayGoals > homeGoals;

    return null;
  }
}
