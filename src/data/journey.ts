import type { ImageMetadata } from 'astro';
import practice from '../assets/kings/practice-2025.webp';

// The Journey page timeline. Entries marked draft need dates and wording confirmed by the team.
// `tournament` links a step to its file in src/content/tournaments/.
export const journey: { when: string; title: string; body: string; tournament?: string; image?: ImageMetadata; imageAlt?: string; draft?: boolean }[] = [
  {
    when: 'Spring 2025',
    title: 'One team, two cities',
    body: 'Six people started it. Cricket fans from San Jose and Fremont formed one team, with a tournament in Chicago as the goal.',
  },
  {
    when: 'Summer 2025',
    title: 'Practice for Chicago',
    body: 'Murtaza Chunia led regular practice through the summer, and a small group turned into a team.',
    image: practice,
    imageAlt: 'Bay Area Kings players at practice in August 2025',
  },
  {
    when: 'Aug 2025',
    title: 'Champions in Chicago',
    body: 'Our first tournament away from home. Bay Area Kings won the Saifee Cricket Championship.',
    tournament: 'chicago-2025',
  },
  {
    when: 'Apr 2026',
    title: 'Champions in Houston',
    body: 'Playing as Taheri Royals, our players won Season 3 of the Shujaee Premier League.',
    tournament: 'houston-2026',
  },
  {
    when: 'Sep 2026',
    title: 'Semi-finals in Chicago',
    body: 'Back in Chicago to defend the title, with Bay Area Knights alongside. We reached the semi-finals.',
    tournament: 'chicago-2026',
  },
  {
    when: 'Today',
    title: '25+ players and growing',
    body: 'From a handful to over 25 players on the roster, with more people asking to join every season.',
  },
  {
    when: 'Mar 2027',
    title: 'Hosting CalCup 2027',
    body: 'After travelling to play, we’re bringing a tournament home. Four Bay Area teams and two from Southern California meet here for CalCup.',
    tournament: 'calcup-2027',
  },
];
