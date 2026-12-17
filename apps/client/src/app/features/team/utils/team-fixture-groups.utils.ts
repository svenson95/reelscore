import type { CompetitionId, ExtendedFixtureDTO } from '@reelscore-sdk/models';

export function findLatestSeasons(
  fixtures: readonly ExtendedFixtureDTO[]
): ReadonlyMap<CompetitionId, number> {
  const seasons = new Map<CompetitionId, number>();

  for (const { league } of fixtures) {
    const latestSeason = seasons.get(league.id);
    if (latestSeason === undefined || league.season > latestSeason) {
      seasons.set(league.id, league.season);
    }
  }

  return seasons;
}

export function groupByCompetition(
  fixtures: ExtendedFixtureDTO[] | null | undefined,
  seasons: ReadonlyMap<CompetitionId, number>
): ExtendedFixtureDTO[][] | null {
  if (!fixtures) return null;

  const groups = new Map<CompetitionId, ExtendedFixtureDTO[]>();
  for (const fixture of fixtures) {
    const { id: competitionId, season } = fixture.league;
    if (season !== seasons.get(competitionId)) continue;

    const group = groups.get(competitionId);
    if (group) {
      group.push(fixture);
    } else {
      groups.set(competitionId, [fixture]);
    }
  }
  return [...groups.values()].sort(
    (first, second) => second.length - first.length
  );
}
