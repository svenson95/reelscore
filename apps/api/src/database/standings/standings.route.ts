import express from 'express';

import type { CompetitionId } from '@reelscore-sdk/models';

import { getWeekDatesArray } from '../date.helper';

import { StandingsController } from './standings.controller';

export const standings = express.Router();

standings.get('/standings-by-id', async (req, res, next) => {
  const queryDate = req.query.date;
  if (typeof queryDate !== 'string') {
    return res.status(400).json({
      message: 'Invalid date query parameter',
    });
  }

  try {
    const standingsController = new StandingsController();
    const competitionId: CompetitionId = Number(req.query.competition);
    const doc = await standingsController.getByCompetitionAndDate(
      competitionId,
      queryDate
    );
    return res.json(doc);
  } catch (error) {
    return next(error);
  }
});

standings.get('/start-top-five', async (req, res, next) => {
  const date = req.query.date;
  if (typeof date !== 'string') {
    return res.status(400).json({
      message: 'Invalid date query parameter',
    });
  }

  try {
    const withEdgeDays = req.query.withEdgeDays === 'true';
    const standingsController = new StandingsController();
    const weekDates = getWeekDatesArray(date, withEdgeDays);
    const weekData = await Promise.all(
      weekDates.map((day) => standingsController.getTopFive(day))
    );
    return res.json(weekData);
  } catch (error) {
    return next(error);
  }
});

standings.get('/match-standings', async (req, res, next) => {
  const teamIds = req.query.teamIds;
  const date = req.query.date;
  if (typeof teamIds !== 'string' || typeof date !== 'string') {
    return res.status(400).json({
      message: 'Invalid query parameters',
    });
  }

  try {
    const standingsController = new StandingsController();
    const competitionId = Number(req.query.competition);
    const doc = await standingsController.getFixtureStandings(
      teamIds,
      competitionId,
      date
    );
    return res.json(doc);
  } catch (error) {
    return next(error);
  }
});
