import type { APIRoute } from 'astro';
import { faqs } from '../data/faqs';
import { format, points } from '../data/rules';
import { calcup, club } from '../data/site';
import { formatDay, getMatches, getTeams } from '../lib/teams';
import { getTournaments, tournamentHref } from '../lib/tournaments';
import { calcupUrl, url } from '../lib/url';

// A plain-text guide to the site for AI tools (llmstxt.org), built from the same data as the pages so it never goes stale.
// The draft playing conditions are left out until the committee confirms them.
export const GET: APIRoute = async ({ site }) => {
  const link = (name: string, path: string, note = '') => `- [${name}](${new URL(path, site)})${note && `: ${note}`}`;
  const teams = await getTeams();
  const teamName = (id: string) => teams.find((t) => t.id === id)?.data.fullName ?? id.replace('Winner SF1', 'Semi-final winner');
  const matches = await getMatches();
  const tournaments = await getTournaments();
  const days = [...new Set(matches.map((m) => m.data.date))];

  const text = `# ${club.name}

> ${club.description}

## ${calcup.name}

${calcup.description}

- Dates: ${calcup.dates}
- Venue: ${calcup.venue}, ${calcup.address}
- Grounds: ${calcup.grounds}
- Presented by ${calcup.presentedBy}, with NACL as partner
- Instagram: ${calcup.instagram.url}

### Format

${format.map((f) => `- ${f.title}: ${f.body}`).join('\n')}
- Points: ${points.map((p) => `${p.result} ${p.pts}`).join(', ')}
- Ball: white cricket ball

### Teams

${teams
  .map((t) => {
    const captain = t.data.players.find((p) => p.captain);
    return link(t.data.fullName, calcupUrl(`teams/${t.id}/`), [`${t.data.players.length} players${t.data.squadPending ? ' so far' : ''}`, captain && `captain ${captain.name}`].filter(Boolean).join(', '));
  })
  .join('\n')}

### Schedule (Pacific time)

${days
  .map((d) => `${formatDay(d)}\n\n${matches.filter((m) => m.data.date === d).map(({ data: m }) => `- ${m.time}, ${m.ground}, ${m.stage}: ${teamName(m.teamA)} vs ${teamName(m.teamB)}`).join('\n')}`)
  .join('\n\n')}

### Questions

${faqs.map((f) => `- ${f.q} ${f.a}`).join('\n')}

### CalCup pages

${link('Overview', calcupUrl())}
${link('Schedule and standings', calcupUrl('schedule/'))}
${link('Teams and squads', calcupUrl('teams/'))}
${link('Format and rules', calcupUrl('format/'))}
${link('Venue and FAQ', calcupUrl('info/'))}
${link('Partners', calcupUrl('partners/'))}
${link('Live scores', club.scorer)}

## Tournaments we've played

${tournaments.filter((t) => t.data.status === 'past').map((t) => link(t.data.short, tournamentHref(t)!, `${t.data.name}, ${t.data.location}, ${t.data.date}. ${t.data.result}. ${t.data.summary}`)).join('\n')}

## Coming up

${tournaments.filter((t) => t.data.status === 'upcoming').map(({ data: t }) => `- ${t.name}, ${t.location}, ${t.date} (${t.participation})`).join('\n')}

## About the club

${link('Home', url())}
${link('Team', url('team/'), 'every player, with role, batting and bowling')}
${link('Our journey', url('journey/'), 'how the club started and grew')}
${link('Tournaments', url('tournaments/'))}
${link('Gallery', url('gallery/'))}
${link('Support us', url('support/'), 'contributions and sponsorship')}
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
