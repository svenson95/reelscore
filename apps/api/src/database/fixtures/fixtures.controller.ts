import type { FlattenMaps } from 'mongoose';

import {
  COMPETITION_ID,
  COMPETITION_ROUNDS,
  STATUS_VALUE_ABANDONED,
  STATUS_VALUE_CANCELLED,
  STATUS_VALUE_POSTPONED,
  STATUS_VALUES_FINISHED,
  STATUS_VALUES_NOT_PLAYED,
  STATUS_VALUES_PLAYING,
} from '@reelscore-sdk/constants';
import {
  getSeason,
  groupCompetitionRounds,
  parseSplitRound,
} from '@reelscore-sdk/helpers';
import type {
  CompetitionId,
  CompetitionRound,
  ExtendedFixtureDTO,
  FixtureDateString,
  FixtureDTO,
  TeamId,
} from '@reelscore-sdk/models';

import { Fixtures } from './fixtures.model';
import { FixturesService } from './fixtures.service';

export type CompetitionRequestType = 'last' | 'next';

const ONE_ROUND_REVERSED_COMPETITION = 10 as CompetitionId;
const LATEST_MATCHDAY_LIMIT = 3;
const FINISHED_STATES = STATUS_VALUES_FINISHED;
const NON_UPCOMING_STATES = [
  ...STATUS_VALUES_FINISHED,
  ...STATUS_VALUES_PLAYING,
  STATUS_VALUE_CANCELLED,
  STATUS_VALUE_POSTPONED,
  STATUS_VALUE_ABANDONED,
  ...STATUS_VALUES_NOT_PLAYED,
];

export class FixturesController {
  private readonly fixturesService = new FixturesService();

  private readonly getFixturesWithResultQuery = () => ({
    $or: [
      {
        'fixture.status.short': {
          $in: FINISHED_STATES,
        },
      },
      {
        'fixture.status.short': {
          $in: STATUS_VALUES_PLAYING,
        },
      },
      {
        'score.fulltime.home': {
          $ne: null,
        },
        'score.fulltime.away': {
          $ne: null,
        },
      },
    ],
  });

  private readonly getFixturesWithoutResultQuery = () => ({
    $and: [
      {
        'fixture.status.short': {
          $nin: NON_UPCOMING_STATES,
        },
      },
      {
        'fixture.date': {
          $gte: new Date().toISOString(),
        },
      },
      {
        $or: [
          {
            'score.fulltime.home': null,
          },
          {
            'score.fulltime.away': null,
          },
        ],
      },
    ],
  });

  async getByTeam(
    teamId: TeamId,
    type: CompetitionRequestType
  ): Promise<ExtendedFixtureDTO[]> {
    const resultFilter =
      type === 'last'
        ? this.getFixturesWithResultQuery()
        : this.getFixturesWithoutResultQuery();

    return Fixtures.find({
      'league.id': { $in: Object.values(COMPETITION_ID) },
      $or: [{ 'teams.home.id': teamId }, { 'teams.away.id': teamId }],
      $and: [resultFilter],
    })
      .sort({ 'fixture.timestamp': type === 'last' ? -1 : 1, 'fixture.id': 1 })
      .limit(30)
      .lean<ExtendedFixtureDTO[]>()
      .exec();
  }

  async getByDate(date: FixtureDateString): Promise<FixtureDTO[]> {
    const fixtures = await this.fixturesService.findByDate(date);
    return fixtures;
  }

  private readonly getRoundsToLoad = (
    competitionId: CompetitionId,
    rounds: CompetitionRound[],
    selectedRound: CompetitionRound,
    type: CompetitionRequestType,
    showAll: boolean
  ): CompetitionRound[] => {
    if (type === 'next' || showAll) return rounds;

    const matchdays = groupCompetitionRounds(competitionId, rounds);
    const selectedRoundIndex = matchdays.findIndex((matchday) =>
      matchday.includes(selectedRound)
    );
    if (selectedRoundIndex < 0) {
      return [selectedRound];
    }

    const start = Math.max(0, selectedRoundIndex + 1 - LATEST_MATCHDAY_LIMIT);
    return matchdays.slice(start, selectedRoundIndex + 1).flat();
  };

  private readonly getLastResultRound = async (
    competitionId: CompetitionId
  ): Promise<CompetitionRound | null> => {
    const fixture = await Fixtures.findOne({
      'league.id': competitionId,
      'league.season': getSeason(competitionId),
      ...this.getFixturesWithResultQuery(),
    })
      .sort({ 'fixture.date': -1 })
      .lean();

    return fixture?.league.round ?? null;
  };

  private readonly getNextUpcomingRound = async (
    competitionId: CompetitionId
  ): Promise<CompetitionRound | null> => {
    const fixture = await Fixtures.findOne({
      'league.id': competitionId,
      'league.season': getSeason(competitionId),
      ...this.getFixturesWithoutResultQuery(),
    })
      .sort({ 'fixture.date': 1 })
      .lean();

    return fixture?.league.round ?? null;
  };

  private readonly getOneRoundCompetitionFixtures = async (
    competitionId: CompetitionId,
    type: CompetitionRequestType
  ): Promise<FlattenMaps<FixtureDTO>[][]> => {
    const currentSeason = { 'league.season': getSeason(competitionId) };

    const resultQuery =
      type === 'last'
        ? this.getFixturesWithResultQuery()
        : this.getFixturesWithoutResultQuery();

    const sortDirection = type === 'last' ? -1 : 1;

    const fixtures = await Fixtures.find({
      'league.id': competitionId,
      ...currentSeason,
      ...resultQuery,
    })
      .sort({ 'fixture.date': sortDirection })
      .lean();

    return fixtures.length ? [fixtures] : [];
  };

  private async getCompetitionFixtures(
    id: CompetitionId,
    type: CompetitionRequestType,
    showAll: boolean
  ): Promise<FlattenMaps<FixtureDTO>[][]> {
    if (id === ONE_ROUND_REVERSED_COMPETITION) {
      return this.getOneRoundCompetitionFixtures(id, type);
    }

    const season = getSeason(id);
    const competitionRounds = COMPETITION_ROUNDS[season]?.[id];
    if (!competitionRounds) return [];

    const scheduledRounds = Object.values(competitionRounds);

    const selectedRound =
      type === 'last'
        ? await this.getLastResultRound(id)
        : await this.getNextUpcomingRound(id);

    if (!selectedRound) return [];

    const competitionFilter = {
      'league.id': id,
      'league.season': season,
    };

    const knownRounds = [...scheduledRounds, selectedRound];
    const hasSplitRounds = knownRounds.some(
      (round) => parseSplitRound(id, round) !== undefined
    );
    let availableRounds = scheduledRounds;

    if (hasSplitRounds) {
      // Include subdivisions with stored fixtures even if the schedule omits them.
      const storedRounds = await Fixtures.distinct(
        'league.round',
        competitionFilter
      );
      const storedSplitRounds = storedRounds.filter(
        (round) => parseSplitRound(id, round) !== undefined
      );
      availableRounds = [
        ...new Set([...scheduledRounds, ...storedSplitRounds]),
      ];
    }

    const roundsToLoad = this.getRoundsToLoad(
      id,
      availableRounds,
      selectedRound,
      type,
      showAll
    );

    const fixtures = await Fixtures.find({
      ...competitionFilter,
      'league.round': { $in: roundsToLoad },
      ...(type === 'last'
        ? this.getFixturesWithResultQuery()
        : this.getFixturesWithoutResultQuery()),
    })
      .sort({ 'fixture.date': type === 'last' ? -1 : 1 })
      .lean();

    if (!fixtures.length) return [];

    const fixturesRounds = [...new Set(fixtures.map((f) => f.league.round))];

    return fixturesRounds.map((round) =>
      fixtures.filter((fixture) => fixture.league.round === round)
    );
  }

  async competitionFixtures(
    type: CompetitionRequestType,
    id: CompetitionId,
    showAll: boolean
  ): Promise<FlattenMaps<FixtureDTO[]>[]> {
    const fixturesController = new FixturesController();
    const fixtures = await fixturesController.getCompetitionFixtures(
      id,
      type,
      showAll
    );

    return fixtures;
  }
}
