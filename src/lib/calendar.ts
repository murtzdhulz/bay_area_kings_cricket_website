// Calendar files (.ics) for CalCup and each team's matches, built from the same schedule as the pages.
import { calcup } from '../data/site';
import { at } from './schema';
import type { Match } from './teams';
import { calcupUrl } from './url';

export interface CalendarEvent {
  uid: string;
  start: string;
  end: string;
  title: string;
  place: string;
  notes: string;
}

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '');
const escape = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
// Calendar files allow 75 bytes a line. Longer lines carry on after a line break and a space.
const fold = (line: string) => {
  const out = [''];
  let bytes = 0;
  for (const char of line) {
    const size = new TextEncoder().encode(char).length;
    if (bytes + size > 74) {
      out.push('');
      bytes = 1;
    }
    out[out.length - 1] += char;
    bytes += size;
  }
  return out.join('\r\n ');
};

export function calendarFile(events: CalendarEvent[]): Response {
  const page = new URL(calcupUrl('schedule/'), import.meta.env.SITE).href;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Bay Area Kings//CalCup 2027//EN',
    'METHOD:PUBLISH',
    ...events.flatMap((e) => [
      'BEGIN:VEVENT',
      `UID:${e.uid}@bayareakings`,
      `DTSTAMP:${stamp(new Date().toISOString())}`,
      `DTSTART:${stamp(e.start)}`,
      `DTEND:${stamp(e.end)}`,
      `SUMMARY:${escape(e.title)}`,
      `LOCATION:${escape(e.place)}`,
      `DESCRIPTION:${escape(`${e.notes}\nLatest schedule: ${page}`)}`,
      `URL:${page}`,
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ];
  return new Response(lines.map(fold).join('\r\n') + '\r\n', { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
}

export const venue = `${calcup.venue}, ${calcup.address}`;

// Start and end of a match. A T10 match with breaks runs about 1 hour 50 minutes when no end time is given.
export function matchTimes({ data: m }: Match) {
  const start = at(m.date, m.time);
  return { start, end: m.endTime ? at(m.date, m.endTime) : new Date(Date.parse(start) + 110 * 60_000).toISOString() };
}
