// Fills in the match day panel (MatchDay.astro), the champions once it's over (CalcupChampions.astro), and the scores and table on the Schedule page.
import { allOut, dayState, fillKnockouts, getScores, liveLine, now, resultLine, standings, winner, type DayData, type DayMatch, type Innings, type Score } from './matchday';
import { lastChecked, refreshScores } from './scorer';

const clock = (ms: number) => new Date(ms).toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' }).replace(/\s/, '\u00a0');
const dayName = (ms: number) => new Date(ms).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', weekday: 'long', month: 'long', day: 'numeric' });

// Only touches the page when something changed, so a link someone is on is not replaced under them.
const fill = (el: Element | null, html: string) => {
  if (!(el instanceof HTMLElement) || el.dataset.html === html) return;
  el.dataset.html = html;
  el.innerHTML = html;
  el.hidden = !html;
};

const sample = Boolean(import.meta.env.PUBLIC_MATCHDAY_SAMPLE);
let connected = sample;
// The Schedule page marks matches by the clock only while no scores are coming in.
export const isConnected = () => connected;

// Shows what is known straight away, then again with the latest scores.
export async function showMatchDay() {
  const source = document.getElementById('matchday-data');
  if (!source) return;
  await render(!connected);
  const data: DayData = JSON.parse(source.textContent!);
  if (sample || !source.dataset.from || now() < Number(source.dataset.from) || document.hidden) return;
  connected = await refreshScores(data, now());
  await render(false);
}

async function render(waiting: boolean) {
  const source = document.getElementById('matchday-data');
  if (!source) return;
  const data: DayData = JSON.parse(source.textContent!);
  const time = now();
  const { scores, sides } = await getScores(data);
  const matches = fillKnockouts(data, scores, sides);
  const team = (key: string) => data.teams.find((t) => t.id === key);
  const name = (key: string) =>
    team(key)?.name ?? (key === 'Winner SF1' ? 'Semi-final winner' : key.replace(' place', ' in league'));
  const crest = (key: string, size: string) => {
    const t = team(key);
    return t ? `<img src="${t.crest}" alt="" class="${size} shrink-0 object-contain">` : `<span class="${size} shrink-0 rounded-full border border-dashed border-gold/40"></span>`;
  };
  const { state, live, next, results, finished } = dayState(matches, scores, time, connected);

  const side = (m: DayMatch, key: 'a' | 'b', s?: Score) => {
    const innings = s?.[key];
    const lost = s?.done && ['a', 'b'].includes(winner(s)) && winner(s) !== key;
    const t = team(m[key]);
    const label = `${crest(m[key], 'size-11')}<span class="min-w-0 font-display text-2xl leading-none font-bold uppercase">${name(m[key])}</span>`;
    return `<div class="flex items-center justify-between gap-3">
      ${t ? `<a href="${t.href}" class="flex min-w-0 items-center gap-3 hover:text-gold">${label}</a>` : `<span class="flex min-w-0 items-center gap-3 text-muted">${label}</span>`}
      ${innings ? `<span class="flex shrink-0 items-baseline gap-2 tabular-nums"><span class="text-sm text-muted">${innings[2]} ov</span><span class="display text-4xl ${lost ? 'text-cream/60' : 'text-gold'}">${total(innings)}</span></span>` : s ? '<span class="shrink-0 text-sm text-muted">Yet to bat</span>' : ''}
    </div>`;
  };
  // A big card, for matches that are on now, or up next when nothing is on.
  const card = (m: DayMatch) => {
    const s = scores[m.id];
    const on = live.includes(m);
    const line = s?.done ? resultLine(m, s, name) : on ? liveLine(m, s, name) : time > m.start ? `Due at ${clock(m.start)}` : `Starts at ${clock(m.start)}`;
    const knockout = m.stage !== 'League';
    return `<article class="card grid content-start gap-4 p-5 ${on || knockout ? 'border-gold/50' : ''} ${knockout ? 'md:col-span-2' : ''}">
      <p class="flex items-center justify-between gap-3 font-display text-base tracking-wider uppercase">
        <span class="font-semibold text-gold">${knockout ? `${m.stage} · ` : ''}${m.ground}</span>
        ${on ? '<span class="flex items-center gap-2 font-semibold"><span class="size-2 rounded-full bg-gold motion-safe:animate-pulse"></span>On now</span>' : `<span class="text-muted">Match ${m.number}</span>`}
      </p>
      ${side(m, 'a', s)}${side(m, 'b', s)}
      ${line ? `<p class="border-t border-line pt-3 text-cream/85">${line}</p>` : ''}
    </article>`;
  };
  const list = (title: string, items: string[]) =>
    items.length ? `<h2 class="display text-3xl">${title}</h2><ul class="mt-3 divide-y divide-line border-y border-line">${items.map((i) => `<li class="py-3">${i}</li>`).join('')}</ul>` : '';
  const nextRow = (m: DayMatch) => `<div class="flex items-center justify-between gap-4">
      <span class="font-display text-xl leading-tight font-bold uppercase">${name(m.a)} <span class="text-gold/80">vs</span> ${name(m.b)}</span>
      <span class="shrink-0 text-right text-sm text-muted">${m.ground}</span></div>`;
  const resultRow = (m: DayMatch) => {
    const s = scores[m.id];
    const line = (key: 'a' | 'b') => `<span class="flex items-center gap-2 ${winner(s) === key ? '' : 'text-cream/70'}">${crest(m[key], 'size-7')}<span class="font-display text-lg font-semibold uppercase">${name(m[key])}</span><span class="ml-auto font-display text-lg font-bold tabular-nums">${s[key] ? total(s[key]) : ''}</span></span>`;
    return `<div class="grid gap-1.5">${line(s.first)}${line(s.first === 'a' ? 'b' : 'a')}<span class="text-sm text-muted">${m.stage === 'League' ? '' : `${m.stage}: `}${resultLine(m, s, name)}</span></div>`;
  };

  const final = matches.at(-1)!;
  const finalScore = scores[final.id];
  const won = finalScore?.done ? winner(finalScore) : 'none';
  const champion = won === 'a' || won === 'b' ? team(final[won]) : undefined;
  const tableCard = () => `<div class="card overflow-hidden"><table class="w-full text-left">
        <caption class="border-b border-line px-4 py-4 text-left font-display text-2xl font-bold uppercase">League table</caption>
        <thead class="label"><tr><th class="py-3 pl-4 font-semibold">Team</th>${['P', 'W', 'NRR', 'Pts'].map((h) => `<th class="px-2 py-3 text-center font-semibold last:pr-4">${h}</th>`).join('')}</tr></thead>
        <tbody>${standings(data, scores).map((r, i, rows) => `<tr class="border-t ${i === 3 && rows[0].p ? 'border-gold/50' : 'border-line/60'}"><td class="py-2.5 pl-4"><a href="${team(r.id)!.href}" class="flex items-center gap-2.5 hover:text-gold">${crest(r.id, 'size-8')}<span class="font-display text-lg font-semibold whitespace-nowrap uppercase">${name(r.id)}</span></a></td>${[r.p, r.w, rate(r.nrr)].map((v) => `<td class="px-2 text-center text-cream/75 tabular-nums">${v}</td>`).join('')}<td class="pr-4 pl-2 text-center font-bold text-gold tabular-nums">${r.pts}</td></tr>`).join('')}</tbody></table>
        <p class="border-t border-line px-4 py-3 text-sm text-muted">The top three reach the knockouts.</p></div>`;

  // After the tournament. Nothing is said about the winner until the scores are in, or have failed to load.
  if (document.documentElement.hasAttribute('data-after') && (champion || !waiting)) {
    const put = (key: string, html: string) => document.querySelectorAll(`[data-champion="${key}"]`).forEach((el) => fill(el, html));
    if (champion) {
      const [us, them] = won === 'a' ? (['a', 'b'] as const) : (['b', 'a'] as const);
      const line = (key: 'a' | 'b') => `${name(final[key])}${finalScore[key] ? ` ${total(finalScore[key])}` : ''}`;
      put('label', 'champions');
      put('name', champion.name);
      put('line', `${champion.name} are the champions`);
      put('score', `${line(us)}, ${line(them)} in the final.<span class="block">${resultLine(final, finalScore, name)}.</span>`);
    } else {
      put('name', 'Thank you');
      put('score', 'CalCup 2027 has been played. Every score is on CalCup Scorer.');
    }
    const played = matches.filter((m) => m.stage !== 'League' && scores[m.id]?.done).reverse();
    fill(document.querySelector('[data-after-knockouts]'), played.length
      ? `<ul class="divide-y divide-line border-y border-line">${played.map((m) => `<li class="py-5">${resultRow(m)}</li>`).join('')}</ul>`
      : '<p class="text-lg text-cream/80">The scores can’t be reached right now. Please try again in a little while.</p>');
    fill(document.querySelector('[data-after-table]'), results.length ? tableCard() : '');
  }

  const panel = document.querySelector<HTMLElement>('[data-matchday] [data-matchday-panel]');
  if (panel) {
    const compact = panel.dataset.matchdayPanel === 'compact';
    const slot = (key: string) => panel.querySelector(`[data-md="${key}"]`);
    const day = live[0] ?? next[0];
    const title =
      state === 'finished'
        ? champion ? `${champion.name} are champions` : 'That’s CalCup 2027'
        : state === 'live'
          ? compact ? 'CalCup is on now' : live[0].stage === 'Final' ? 'The final is on' : 'On now'
          : state === 'before' && time < next[0].start
            ? `First ball at ${clock(next[0].start)}`
            : state === 'overnight'
              ? `Back at ${clock(next[0].start)}`
              : next[0].stage === 'Final' ? 'The final is next' : 'Up next';
    // Say so when the live scores have stopped updating, usually because the phone lost signal.
    const stale = !sample && connected && live.length > 0 && Date.now() - lastChecked() > 2 * 60_000;
    fill(slot('when'), `${day ? `Day ${day.day} · ${dayName(day.start)}` : 'CalCup 2027'}${stale ? `<span class="block text-base font-medium text-cream/75 normal-case">Scores from ${clock(lastChecked())}. Trying to update.</span>` : ''}`);
    fill(slot('title'), title);
    fill(slot('main'), (live.length ? live : next.length ? next : finalScore ? [final] : []).map(card).join(''));
    fill(slot('next'), live.length && next.length ? list(`Next at ${clock(next[0].start)}`, next.map(nextRow)) : '');
    if (!compact) {
      const recent = results.filter((m) => state !== 'finished' || m !== final).slice(0, 4);
      fill(slot('results'), list('Latest results', recent.map(resultRow)));
      // Matches have finished but no scores came in: point to the scorer instead of showing a table of zeros.
      const noScores = !connected && !results.length && matches[0].end <= time;
      fill(slot('table'), noScores && waiting ? '' : noScores ? `<div class="card p-6"><h2 class="display text-3xl">Scores and table</h2>
        <p class="mt-3 text-cream/80">Follow every match on CalCup Scorer.</p>
        <a href="${panel.dataset.scorer}" target="_blank" rel="noopener noreferrer" class="btn-ghost mt-5 !px-5 !py-2.5 !text-base">Open the scorer ↗</a></div>` : tableCard());
    }
  }

  // The Schedule page: scores on the match cards, teams in the knockouts, and the table in order.
  for (const m of matches) {
    const el = document.querySelector<HTMLElement>(`[data-match="${m.id}"]`);
    if (!el) continue;
    const s = scores[m.id];
    for (const key of ['a', 'b'] as const) {
      const innings = s?.[key];
      fill(el.querySelector(`[data-score="${key}"]`), innings ? total(innings) : '');
      const t = team(m[key]);
      const empty = el.querySelector(`[data-slot-team="${key}"]`);
      if (t && empty) fill(empty, `${crest(t.id, 'size-10 lg:size-12')}<span class="font-display text-xl font-bold text-cream uppercase">${t.name}</span>`);
    }
    if (m.stage !== 'League') el.dataset.teams = `${m.a} ${m.b}`;
    fill(el.querySelector('[data-result]'), s ? (s.done ? resultLine(m, s, name) : liveLine(m, s, name)) : '');
  }
  if (connected && document.querySelector('[data-jump-now]')) {
    const has = (el: Element, list: DayMatch[]) => list.some((m) => el.querySelector(`[data-match="${m.id}"]`));
    let target: HTMLElement | undefined;
    document.querySelectorAll<HTMLElement>('[data-slot]').forEach((el) => {
      const inSlot = matches.filter((m) => el.querySelector(`[data-match="${m.id}"]`));
      el.dataset.state = has(el, live) ? 'now' : !live.length && has(el, next) ? 'next' : state !== 'finished' && inSlot.every((m) => finished.includes(m)) ? 'done' : '';
      if (!target && (el.dataset.state === 'now' || el.dataset.state === 'next')) target = el;
    });
    for (const jump of document.querySelectorAll<HTMLAnchorElement>('[data-jump-now]')) {
      jump.hidden = !target || time < matches[0].start - 12 * 3_600_000;
      if (target) {
        jump.href = `#${target.id}`;
        jump.textContent = target.dataset.state === 'now' ? 'On now ↓' : 'Up next ↓';
      }
    }
  }
  const body = document.querySelector('[data-league-table]');
  if (body && results.length) {
    standings(data, scores).forEach((r) => {
      const row = body.querySelector(`[data-team-row="${r.id}"]`)!;
      [r.p, r.w, r.l, r.nr, rate(r.nrr), r.pts].forEach((v, i) => (row.children[i + 1].textContent = String(v)));
      body.append(row);
    });
  }
}

// Runs and wickets, or just the runs once a side is all out.
const total = (i: Innings) => (allOut(i) ? `${i[0]}` : `${i[0]}/${i[1]}`);
const rate = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(3)}`;
