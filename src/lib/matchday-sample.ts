// Made-up scores for previews only (npm run build with PUBLIC_MATCHDAY_SAMPLE=1). Never part of the live site.
import finals from '../data/scores.sample.json';
import type { DayData, Score, Scores } from './matchday';
import { balls } from './matchday';

export function sampleScores(data: DayData, time: number): Scores {
  const out: Scores = {};
  for (const m of data.matches) {
    const final = (finals as unknown as Scores)[m.id];
    if (!final || time < m.start) continue;
    // Each match finishes ten minutes before its slot ends.
    const part = (time - m.start) / (m.end - m.start - 10 * 60_000);
    if (part >= 1) {
      out[m.id] = final;
      continue;
    }
    // Part way through: the first side bats for the first half, the second side after that.
    const second = final.first === 'a' ? 'b' : 'a';
    const at = (side: 'a' | 'b', share: number): [number, number, string] => {
      const [runs, wickets, overs] = final[side]!;
      const faced = Math.floor(balls(overs) * share);
      return [Math.floor(runs * share), Math.floor(wickets * share), faced % 6 ? `${Math.floor(faced / 6)}.${faced % 6}` : `${faced / 6}`];
    };
    const score: Score = { first: final.first };
    score[final.first] = part < 0.5 ? at(final.first, part * 2) : final[final.first];
    if (part >= 0.52) score[second] = at(second, (part - 0.5) * 2);
    out[m.id] = score;
  }
  return out;
}
