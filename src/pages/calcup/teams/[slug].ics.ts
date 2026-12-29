import type { APIRoute, GetStaticPaths } from 'astro';
import { calendarFile, matchTimes, venue } from '../../../lib/calendar';
import { getMatches, getTeams, type Team } from '../../../lib/teams';

export const getStaticPaths = (async () => (await getTeams()).map((team) => ({ params: { slug: team.id }, props: { team } }))) satisfies GetStaticPaths;

// One team's matches. The semi-final and final aren't in it, because the teams aren't known until the league is over.
export const GET: APIRoute<{ team: Team }> = async ({ props: { team } }) => {
  const teams = await getTeams();
  const name = (id: string) => teams.find((t) => t.id === id)?.data.fullName ?? id;
  const matches = (await getMatches()).filter(({ data: m }) => m.teamA === team.id || m.teamB === team.id);
  return calendarFile(
    matches.map((match) => {
      const m = match.data;
      return {
        uid: `calcup-2027-m${m.number}-${team.id}`,
        ...matchTimes(match),
        title: `CalCup: ${name(team.id)} vs ${name(m.teamA === team.id ? m.teamB : m.teamA)}`,
        place: `${m.ground}, ${venue}`,
        notes: `Match ${m.number}, ${m.stage}.`,
      };
    }),
  );
};
