// A tournament's matches in the order they were played, read from its "results" and "scorecard", so the scores are only
// written down once. Used by "Road to the title" and "Relive the final".
import type { Tournament } from './tournaments';

export type Played = { day: string; stage?: string; opponent: string; result: string; ours?: string; theirs?: string };

export function roadOf({ data: t }: Tournament): Played[] {
  // "Sun: Qualifier, Haideri Knights 119/1" and "Won by 10 wickets, 120/0"
  const matches: Played[] = t.results
    .flatMap((r) => r.matches)
    .reverse()
    .map((m) => {
      const opponent = t.teams.find((team) => m.match.includes(team.name))?.name;
      const parts = opponent && m.match.match(new RegExp(`^(Fri|Sat|Sun): (?:(.+), )?${opponent}(?: (.+))?$`));
      if (!opponent || !parts) throw new Error(`${t.short}: can't read "${m.match}" for the road to the title`);
      const [result, ours] = m.result.split(', ');
      return { day: parts[1], stage: parts[2], opponent, result, ours, theirs: parts[3] };
    });
  const [us, them] = t.scorecard!.teams;
  const margin = t.scorecard!.note.match(/won (by [^.]+)\./)![1];
  matches.push({ day: matches[matches.length - 1].day, stage: 'Final', opponent: them.name, result: `Won ${margin}`, ours: us.score, theirs: them.score });
  return matches;
}
