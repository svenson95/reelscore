import express from 'express';

import type { CompetitionDetails } from '@lib/shared';

import { Competitions } from './competitions.model';

export const competitions = express.Router();

competitions.get('/by-id', async (req, res, next) => {
  const { competition } = req.query;
  const competitionId =
    typeof competition === 'string' && /^[1-9]\d*$/.test(competition)
      ? Number(competition)
      : Number.NaN;

  if (!Number.isSafeInteger(competitionId)) {
    return res
      .status(400)
      .json({ message: 'Invalid competition query parameter' });
  }

  try {
    const details = await Competitions.findOne({ 'league.id': competitionId })
      .select({
        _id: 0,
        'country.name': 1,
        'seasons.year': 1,
        'seasons.start': 1,
        'seasons.end': 1,
      })
      .lean<CompetitionDetails>()
      .exec();

    return res.json(details);
  } catch (error) {
    return next(error);
  }
});
