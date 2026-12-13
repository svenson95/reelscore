import { createServer } from 'node:http';

const date = '2026-08-18';
const kickoff = `${date}T18:00:00.000Z`;
const fixture = {
  _id: '000000000000000000000144',
  fixture: {
    id: 14401,
    date: kickoff,
    timestamp: Date.parse(kickoff) / 1000,
    timezone: 'Europe/Berlin',
    status: { long: 'Match Finished', short: 'FT', elapsed: 90, extra: null },
  },
  league: {
    id: 39,
    name: 'Premier League',
    country: 'England',
    season: 2026,
    round: 'Regular Season - 1',
  },
  teams: {
    home: { id: 42, name: 'Arsenal', winner: true },
    away: { id: 40, name: 'Liverpool', winner: false },
  },
  goals: { home: 2, away: 1 },
  score: { fulltime: { home: 2, away: 1 } },
  final: { firstLegResult: null, winnerOfFinal: null },
  hasRedCard: { home: true, away: false },
  hasTopScorer: { home: true, away: true },
};
const fixtures = [
  fixture,
  {
    ...fixture,
    _id: '000000000000000000000145',
    fixture: { ...fixture.fixture, id: 14402 },
    hasRedCard: undefined,
    hasTopScorer: { home: false },
  },
];

createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost:3333');
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Content-Type', 'application/json');

  if (request.method === 'GET' && url.pathname === '/fixtures/by-date') {
    const edgeDays = url.searchParams.get('withEdgeDays') === 'true';
    const week = Array.from({ length: edgeDays ? 9 : 7 }, () => []);
    const requestedDate = url.searchParams.get('date');
    if (requestedDate >= '2026-08-17' && requestedDate <= '2026-08-23') {
      week[edgeDays ? 2 : 1] = fixtures;
    }
    return response.end(JSON.stringify(week));
  }

  if (request.method === 'GET') {
    return response.end('[]');
  }

  response.writeHead(405);
  return response.end();
}).listen(3333, 'localhost', () => {
  console.log(
    `Open http://localhost:4200/${date} with the Angular dev server running.`
  );
});
