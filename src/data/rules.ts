// The format matches the CalCup Schedule sheet (December 2026): one league, then a semi-final and a final.
export const format = [
  { step: '01', title: 'Six teams', body: 'Four Bay Area teams and two visiting teams from Southern California.' },
  { step: '02', title: 'Two days', body: 'Saturday and Sunday, March 20–21, 2027. In the league, every team plays the other five once.' },
  { step: '03', title: 'One cup', body: 'The top three go through. 2nd plays 3rd in the semi-final, and the winner meets the league leaders in the final.' },
];

// Points and playing conditions, confirmed by the organizers in December 2026.

// `term` is a word in the text that people can tap for an explanation (see data/terms.ts).
export const points: { result: string; pts: number; term?: string }[] = [
  { result: 'Win', pts: 2 },
  { result: 'Tie / no result', pts: 1, term: 'no result' },
  { result: 'Loss', pts: 0 },
];

export const rules: { title: string; body: string; term?: string }[] = [
  { title: 'Overs', body: '10 overs per side. Each bowler can bowl a maximum of 2 overs.', term: 'overs' },
  { title: 'Powerplay', body: 'Overs 1–3. Only two fielders allowed outside the inner circle.', term: 'inner circle' },
  { title: 'Squads', body: 'Up to 14 players per squad, 11 on the field. Squads are locked before the first match.' },
  { title: 'Ball', body: 'White cricket ball.' },
  { title: 'Timing', body: 'Each innings should finish within 40 minutes. Teams report 30 minutes before their match.', term: 'innings' },
  { title: 'Ties', body: 'A tied knockout match is decided by a Super Over.', term: 'Super Over' },
  { title: 'Standings', body: 'Teams level on points are separated by net run rate, then head-to-head result.', term: 'net run rate' },
  { title: 'Umpires', body: 'The umpires’ decisions are final. Disputes go to the tournament committee.' },
];
