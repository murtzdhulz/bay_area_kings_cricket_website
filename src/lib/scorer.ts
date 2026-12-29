// Live scores from CalCup Scorer (github.com/mustansirlokhandwala/CalCupScorer). The app keeps a small public summary of
// every match, which anyone can read without signing in. We only read it.
import type { DayData, Innings, Score, Scores } from './matchday';

const documents = 'projects/gen-lang-client-0464828134/databases/calcup-2027/documents';
const url = `https://firestore.googleapis.com/v1/${documents}:batchGet`;
const key = (number: number) => `calcup2027_m${String(number).padStart(2, '0')}`;

type Value = { stringValue?: string; integerValue?: string; doubleValue?: number; booleanValue?: boolean; mapValue?: { fields?: Record<string, Value> } };
type Fields = Record<string, Value>;
const text = (v?: Value) => v?.stringValue?.trim() ?? '';
const number = (v?: Value) => Number(v?.integerValue ?? v?.doubleValue ?? 0) || 0;

const summaries = new Map<number, Fields>();
let checkedAt = 0;
let polls = 0;

async function load(numbers: number[]) {
  const response = await fetch(url, {
    method: 'POST',
    // The app allows any website to read this, and nothing about the visitor is sent.
    credentials: 'omit',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ documents: numbers.map((n) => `${documents}/matchSummaries/${key(n)}`) }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Scores: ${response.status}`);
  const found: { found?: { name: string; fields: Fields } }[] = await response.json();
  for (const { found: doc } of found) if (doc) summaries.set(Number(doc.name.slice(-2)), doc.fields);
  checkedAt = Date.now();
}

export const lastChecked = () => checkedAt;

// Asks for every match the first time and every ten minutes, and in between only for matches that could have changed,
// so visitors add very little to the app's usage.
export async function refreshScores(data: DayData, time: number): Promise<boolean> {
  const soon = time + 10 * 60_000;
  const all = !summaries.size || polls++ % 20 === 19;
  const wanted = data.matches.filter((m) => all || (m.start <= soon && !summaries.get(m.number)?.isMatchOver?.booleanValue));
  try {
    if (wanted.length) await load(wanted.map((m) => m.number));
    else checkedAt = Date.now();
  } catch {
    // No signal, or the app is down: keep what we have and try again next time.
  }
  return summaries.size > 0;
}

// Turns the app's summaries into our scores, and fills in the knockout teams the app has settled on.
export function readScores(data: DayData): { scores: Scores; sides: Record<string, { a: string; b: string }> } {
  const teamId = (name: string) => data.teams.find((t) => t.name.toLowerCase() === name.toLowerCase())?.id;
  const scores: Scores = {};
  const sides: Record<string, { a: string; b: string }> = {};
  for (const m of data.matches) {
    const f = summaries.get(m.number);
    if (!f) continue;
    const [a, b] = [teamId(text(f.teamA)), teamId(text(f.teamB))];
    if (!a || !b) continue;
    sides[m.id] = { a, b };

    const innings = [f.innings1, f.innings2].map((v) => v?.mapValue?.fields ?? {});
    const over = f.isMatchOver?.booleanValue === true;
    const second = number(f.currentInnings) === 2;
    const begun = innings.some((i) => number(i.totalBalls) || number(i.totalRuns) || number(i.totalWickets));
    if (!over && !second && !begun) continue;

    const opener = teamId(text(innings[0].battingTeam)) ?? teamId(text(f.battingFirst));
    const first = opener === b ? 'b' : 'a';
    const overs = number(f.maxOvers) || 10;
    // All out is ten wickets, or fewer when a short-handed side's innings ended early. The squad on a match can have 12 or 13 names.
    const line = (i: Fields, ended: boolean): Innings => {
      const [runs, wickets, faced, squad] = [i.totalRuns, i.totalWickets, i.totalBalls, i.squadSize].map(number);
      return [runs, wickets, faced % 6 ? `${Math.floor(faced / 6)}.${faced % 6}` : `${faced / 6}`, wickets >= 10 || (ended && faced < overs * 6 && squad > 1 && wickets >= squad - 1)];
    };
    const result = text(f.resultText);
    const calledOff = over && !text(f.winner) && /abandon|no result/i.test(result);
    const winner = teamId(text(f.winner));
    const score: Score = { first, done: over };
    if (overs !== 10) score.overs = overs;
    if (begun || !calledOff) score[first] = line(innings[0], second || over);
    if (second) score[first === 'a' ? 'b' : 'a'] = line(innings[1], over && winner !== teamId(text(innings[1].battingTeam)));
    if (over && result) score.text = calledOff ? 'No result' : result;
    if (calledOff) score.winner = 'none';
    else if (winner) score.winner = winner === a ? 'a' : 'b';
    scores[m.id] = score;
  }
  return { scores, sides };
}
