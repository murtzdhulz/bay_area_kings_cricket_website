import type { APIRoute } from 'astro';
import { calcup } from '../../data/site';
import { calendarFile, matchTimes, venue } from '../../lib/calendar';
import { getMatches } from '../../lib/teams';

// The tournament weekend: one event a day, from the first ball to the end of the last match.
export const GET: APIRoute = async () => {
  const matches = await getMatches();
  return calendarFile(
    [...new Set(matches.map((m) => m.data.day))].map((day) => {
      const list = matches.filter((m) => m.data.day === day);
      const times = list.map(matchTimes);
      const knockouts = list.filter((m) => m.data.stage !== 'League').map((m) => `${m.data.stage} at ${m.data.time}.`);
      return {
        uid: `calcup-2027-day-${day}`,
        start: times.map((t) => t.start).sort()[0],
        end: times.map((t) => t.end).sort().at(-1)!,
        title: `${calcup.name} · Day ${day}`,
        place: venue,
        notes: [`${list.length} matches.`, ...knockouts].join(' '),
      };
    }),
  );
};
