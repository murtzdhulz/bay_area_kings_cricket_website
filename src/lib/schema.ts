// Structured data (schema.org), so search engines and AI tools can read who we are and when CalCup is on.
// Only facts already shown on the pages. No phone numbers, emails or payment details.
import { calcup, club } from '../data/site';
import type { Match, Team } from './teams';
import { calcupUrl, url } from './url';

const abs = (path: string) => new URL(path, import.meta.env.SITE).href;
const clubId = abs(url('#club'));
const calcupId = abs(calcupUrl('#event'));

export const clubSchema = {
  '@type': 'SportsTeam',
  '@id': clubId,
  name: club.name,
  sport: 'Cricket',
  description: club.description,
  url: abs(url()),
  logo: abs(url('kings-icon.png')),
  areaServed: ['San Jose, California', 'Fremont, California'],
};

export const siteSchema = { '@type': 'WebSite', name: club.name, url: abs(url()), inLanguage: 'en-US', publisher: { '@id': clubId } };

// "2121 Depot Rd, Hayward, CA 94545"
const [street, city, stateZip] = calcup.address.split(', ');
const [state, zip] = stateZip.split(' ');
const venue = {
  '@type': 'Place',
  name: calcup.venue,
  address: { '@type': 'PostalAddress', streetAddress: street, addressLocality: city, addressRegion: state, postalCode: zip, addressCountry: 'US' },
};

// "4:30 PM" on 2027-03-21 -> "2027-03-21T16:30:00-07:00". CalCup is in March, after the clocks change.
export function at(date: string, time: string): string {
  const [, h, m, half] = time.match(/^(\d+):(\d+) (AM|PM)$/)!;
  return `${date}T${String((Number(h) % 12) + (half === 'PM' ? 12 : 0)).padStart(2, '0')}:${m}:00-07:00`;
}

export function calcupSchema(matches: Match[], teams: Team[]) {
  const last = matches.at(-1)?.data;
  return {
    '@type': 'SportsEvent',
    '@id': calcupId,
    name: calcup.name,
    alternateName: calcup.shortName,
    sport: 'Cricket',
    description: calcup.description,
    url: abs(calcupUrl()),
    image: abs(url('og-calcup.png')),
    startDate: calcup.startsAt,
    ...(last?.endTime && { endDate: at(last.date, last.endTime) }),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: venue,
    organizer: { '@type': 'SportsTeam', '@id': clubId, name: club.name, url: abs(url()) },
    sponsor: { '@type': 'Organization', name: calcup.presentedBy, url: 'https://www.phizenix.com/' },
    competitor: teams.map((t) => ({ '@type': 'SportsTeam', name: t.data.fullName, url: abs(calcupUrl(`teams/${t.id}/`)) })),
  };
}

export function matchesSchema(matches: Match[], teams: Team[]) {
  const team = (id: string) => teams.find((t) => t.id === id);
  return matches.map(({ data: m }) => {
    const [a, b] = [team(m.teamA), team(m.teamB)];
    return {
      '@type': 'SportsEvent',
      name: `CalCup 2027 match ${m.number}: ${a?.data.fullName ?? m.teamA} vs ${b?.data.fullName ?? m.teamB.replace('Winner SF1', 'Semi-final winner')}`,
      sport: 'Cricket',
      startDate: at(m.date, m.time),
      ...(m.endTime && { endDate: at(m.date, m.endTime) }),
      eventStatus: 'https://schema.org/EventScheduled',
      location: { ...venue, name: `${m.ground}, ${calcup.venue}` },
      ...(a && b && { competitor: [a, b].map((t) => ({ '@type': 'SportsTeam', name: t.data.fullName })) }),
      superEvent: { '@id': calcupId },
    };
  });
}

export const faqSchema = (faqs: { q: string; a: string }[]) => ({
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

export const squadSchema = (team: Team) => ({
  '@type': 'SportsTeam',
  name: team.data.fullName,
  sport: 'Cricket',
  url: abs(calcupUrl(`teams/${team.id}/`)),
  memberOf: { '@id': calcupId },
  athlete: team.data.players.map((p) => ({ '@type': 'Person', name: p.name })),
});

// Trail from the home page to a page, e.g. crumbs(['Tournaments', url('tournaments/')], ['Houston 2026', ...]).
export const crumbs = (...trail: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: ([['Home', url()], ...trail] as [string, string][]).map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) })),
});
