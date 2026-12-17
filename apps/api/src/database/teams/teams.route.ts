import express from 'express';

import { Teams } from './teams.model';

export const teams = express.Router();

teams.get('/by-id', async (req, res, next) => {
  const { team } = req.query;
  const teamId =
    typeof team === 'string' && /^[1-9]\d*$/.test(team)
      ? Number(team)
      : Number.NaN;

  if (!Number.isSafeInteger(teamId)) {
    return res.status(400).json({ message: 'Invalid team query parameter' });
  }

  try {
    const document = await Teams.findOne({ 'team.id': teamId }).lean().exec();
    return res.json(document);
  } catch (error) {
    return next(error);
  }
});
