// Match day: works out what is on, what is next, the results and the league table from the clock and the scores.
// Scores come from CalCup Scorer (lib/scorer.ts). src/data/scores.json can add to them, such as a Super Over winner.
// Without scores the pages still show what's on now and up next, from the clock.
import saved from '../data/scores.json';
import { readScores } from './scorer';

// Runs, wickets, overs ("9.3" is nine overs and three balls) and whether the side was all out.
export type Innings = [number, number, string, boolean?];
export interface Score {
  first: 'a' | 'b'; // the side that batted first
  a?: Innings;
  b?: Innings;
  done?: boolean;
  // Only when the runs don't settle it: a Super Over, or a match called off ("none").
  winner?: 'a' | 'b' | 'none';
  // Overs a side, when a match is cut short (10 otherwise).
  overs?: number;
  // The result as CalCup Scorer words it.
  text?: string;
}
export type Scores = Record<string, Score>;
export interface DayTeam { id: string; name: string; full: string; crest: string; href: string }
export interface DayMatch { id: string; number: number; day: number; date: string; time: string; ground: string; stage: string; start: number; end: number; a: string; b: string }
export interface DayData { teams: DayTeam[]; matches: DayMatch[] }
export interface Row { id: string; p: number; w: number; l: number; nr: number; nrr: number; pts: number }

const sample = Boolean(import.meta.env.PUBLIC_MATCHDAY_SAMPLE);
export const now = () => (sample ? (window as unknown as { matchdayNow: number }).matchdayNow : Date.now());

type Sides = Record<string, { a: string; b: string }>;
export async function getScores(data: DayData): Promise<{ scores: Scores; sides: Sides }> {
  // Made-up scores, for trying the page out. Left out of the normal build.
  if (import.meta.env.PUBLIC_MATCHDAY_SAMPLE) return { scores: (await import('./matchday-sample')).sampleScores(data, now()), sides: {} };
  return combine(readScores(data), saved as unknown as Record<string, Partial<Score>>);
}

// Adds what was entered by hand to what the app says, and settles a tied semi-final by who plays in the final.
export function combine({ scores, sides }: { scores: Scores; sides: Sides }, byHand: Record<string, Partial<Score>>) {
  for (const [id, extra] of Object.entries(byHand)) scores[id] = { ...scores[id], ...extra, text: extra.text } as Score;
  const [semi, last] = [scores.sf1, sides.final];
  if (semi?.done && winner(semi) === 'tie' && sides.sf1 && last) {
    const through = (['a', 'b'] as const).find((key) => [last.a, last.b].includes(sides.sf1[key]));
    if (through) scores.sf1 = { ...semi, winner: through, text: undefined };
  }
  return { scores, sides };
}

export const allOut = (i: Innings) => i[3] ?? i[1] >= 10;

export const balls = (overs: string) => {
  const [o, b = '0'] = overs.split('.');
  return Number(o) * 6 + Number(b);
};

export function winner(s: Score): 'a' | 'b' | 'tie' | 'none' {
  if (s.winner) return s.winner;
  if (!s.a || !s.b) return 'none';
  return s.a[0] === s.b[0] ? 'tie' : s.a[0] > s.b[0] ? 'a' : 'b';
}

// Points first, then net run rate, then the match between the two. A side that is all out counts as facing all its overs.
export function standings(data: DayData, scores: Scores): Row[] {
  const rows = new Map(data.teams.map((t) => [t.id, { id: t.id, p: 0, w: 0, l: 0, nr: 0, nrr: 0, pts: 0, rf: 0, bf: 0, ra: 0, ba: 0 }]));
  const played = data.matches.filter((m) => m.stage === 'League' && scores[m.id]?.done);
  for (const m of played) {
    const s = scores[m.id];
    const won = winner(s);
    for (const [me, them] of [['a', 'b'], ['b', 'a']] as const) {
      const row = rows.get(m[me])!;
      row.p++;
      if (won === me) (row.w++, (row.pts += 2));
      else if (won === them) row.l++;
      else (row.nr++, row.pts++);
      const [mine, theirs] = [s[me], s[them]];
      if (won === 'none' || !mine || !theirs) continue;
      row.rf += mine[0];
      row.bf += allOut(mine) ? (s.overs ?? 10) * 6 : balls(mine[2]);
      row.ra += theirs[0];
      row.ba += allOut(theirs) ? (s.overs ?? 10) * 6 : balls(theirs[2]);
    }
  }
  const beat = (x: string, y: string) => {
    const m = played.find((g) => [g.a, g.b].includes(x) && [g.a, g.b].includes(y));
    if (!m) return 0;
    const won = winner(scores[m.id]);
    return won === 'a' || won === 'b' ? (m[won] === x ? -1 : 1) : 0;
  };
  return [...rows.values()]
    .map((r) => ({ ...r, nrr: (r.bf ? (r.rf * 6) / r.bf : 0) - (r.ba ? (r.ra * 6) / r.ba : 0) }))
    .sort((x, y) => y.pts - x.pts || Number(y.nrr.toFixed(3)) - Number(x.nrr.toFixed(3)) || beat(x.id, y.id));
}

// Puts the real teams into the semi-final and the final once the matches before them are finished.
export function fillKnockouts(data: DayData, scores: Scores, sides: Sides = {}): DayMatch[] {
  const league = data.matches.filter((m) => m.stage === 'League');
  const table = league.every((m) => scores[m.id]?.done) ? standings(data, scores) : [];
  const filled = data.matches.map((m) => ({ ...m, ...(m.stage !== 'League' && sides[m.id]) }));
  const team = (key: string) => {
    const place = key.match(/^(\d)\w\w place$/);
    if (place) return table[Number(place[1]) - 1]?.id ?? key;
    if (key !== 'Winner SF1') return key;
    const semi = filled.find((m) => m.id === 'sf1');
    const won = semi && scores.sf1?.done ? winner(scores.sf1) : 'none';
    return semi && (won === 'a' || won === 'b') ? semi[won] : key;
  };
  for (const m of filled) {
    m.a = team(m.a);
    m.b = team(m.b);
  }
  return filled;
}

export type State = 'before' | 'live' | 'break' | 'overnight' | 'finished';
// connected: the app is sending scores, so matches start and finish when it says so, even when the day runs late.
export function dayState(matches: DayMatch[], scores: Scores, time: number, connected = false) {
  // A match nobody finished in the app is over once a later one starts on the same ground, or two hours past its slot.
  const passed = (m: DayMatch) => time >= m.end + 2 * 3_600_000 || matches.some((n) => n.ground === m.ground && n.start > m.start && scores[n.id]);
  const done = (m: DayMatch) => scores[m.id]?.done || (connected ? passed(m) : time >= m.end && !scores[m.id]);
  const live = matches.filter((m) => !done(m) && (scores[m.id] || (!connected && time >= m.start)));
  const ahead = matches.filter((m) => !done(m) && !live.includes(m));
  const next = ahead.filter((m) => m.start === ahead[0].start);
  const results = matches.filter((m) => scores[m.id]?.done).reverse();
  const finished = matches.filter(done);
  const state: State = live.length
    ? 'live'
    : !ahead.length
      ? 'finished'
      : !finished.length
        ? 'before'
        : finished.at(-1)!.day !== next[0].day
          ? 'overnight'
          : 'break';
  return { state, live, next, results, finished };
}

// "Sharks won by 7 wickets"
export function resultLine(m: DayMatch, s: Score, name: (key: string) => string): string {
  if (s.text) return s.text;
  const won = winner(s);
  if (won === 'none') return 'No result';
  if (won === 'tie') return 'Match tied';
  const [me, them] = won === 'a' ? [s.a, s.b] : [s.b, s.a];
  if (!me || !them) return `${name(m[won])} won`;
  if (me[0] === them[0]) return `${name(m[won])} won the Super Over`;
  const n = s.first === won ? me[0] - them[0] : 10 - me[1];
  return `${name(m[won])} won by ${n} ${s.first === won ? 'run' : 'wicket'}${n === 1 ? '' : 's'}`;
}

// "Royals need 23 from 14 balls", or who is batting in the first innings.
export function liveLine(m: DayMatch, s: Score | undefined, name: (key: string) => string): string {
  if (!s || s.done) return '';
  const second = s.first === 'a' ? 'b' : 'a';
  const [one, two] = [s[s.first], s[second]];
  if (!one) return '';
  if (!two) return balls(one[2]) >= (s.overs ?? 10) * 6 || allOut(one) ? 'Innings break' : `${name(m[s.first])} batting first`;
  const need = one[0] + 1 - two[0];
  // A shortened match can have a revised target, which the summary doesn't include.
  if (s.overs && s.overs !== 10) return `${s.overs} overs a side`;
  const left = 60 - balls(two[2]);
  if (need <= 0 || left <= 0) return '';
  return `${name(m[second])} need ${need} from ${left} ball${left === 1 ? '' : 's'}`;
}
