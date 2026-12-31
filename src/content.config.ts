import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One JSON file per team in src/content/teams/. The file name is the team's URL slug.
const teams = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/teams' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      // How the team is named in full, e.g. "Bay Area Giants".
      fullName: z.string(),
      code: z.string().length(3),
      // Bay Area teams or the visiting teams from Southern California.
      region: z.enum(['Bay Area', 'Visiting']),
      // Set once the committee confirms the format. Teams without a group are listed without standings.
      group: z.enum(['A', 'B']).optional(),
      colours: z.object({ primary: z.string(), secondary: z.string() }),
      colourNames: z.string().optional(),
      // crest: the emblem on its own (Mark), for small spots such as match cards and the league table.
      // crestFull: the full shield crest with the team name, for big spots. Falls back to crest.
      crest: image().optional(),
      crestFull: image().optional(),
      // Kit renders (src/assets/teams/*-kit.webp) are kept for later use but not shown on the site since December 2026.
      kit: image().optional(),
      placeholder: z.boolean().default(false),
      // The team still has to send its full list of players.
      squadPending: z.boolean().default(false),
      // Set on our own team: a site path to link to, e.g. "team/".
      clubPage: z.string().optional(),
      // In the order of the approved squad flyer. An empty list means the squad is still to be announced.
      // Number, role, batting and bowling come from the Roster tab of the CalCup sheet.
      players: z.array(
        z.object({
          name: z.string(),
          // Jersey number as written in the Roster, e.g. "07".
          number: z.string().optional(),
          role: z.enum(['Batter', 'Wicket-keeper', 'All-rounder', 'Bowler']).optional(),
          batting: z.enum(['Right-hand bat', 'Left-hand bat']).optional(),
          // e.g. "Right-arm medium". Left out for players who don't bowl.
          bowling: z.string().optional(),
          captain: z.boolean().default(false),
          viceCaptain: z.boolean().default(false),
          // Square headshot in src/assets/players/. Players without one show their initials.
          photo: image().optional(),
          // Taller 5:6 photo in src/assets/player-cards/, for the player's card. Falls back to the headshot.
          portrait: image().optional(),
        }),
      ),
    }),
});

// teamA/teamB are team slugs (e.g. "giants") or a label such as "A1" or "Winner SF1".
const matches = defineCollection({
  loader: file('src/content/matches.json'),
  schema: z.object({
    number: z.number(),
    day: z.union([z.literal(1), z.literal(2)]),
    date: z.string(),
    // Start and end, Pacific time, as written in the CalCup Schedule sheet (e.g. "8:00 AM").
    time: z.string(),
    endTime: z.string().optional(),
    ground: z.string(),
    stage: z.enum(['League', 'Group A', 'Group B', 'Semi-final', 'Final']),
    // A team id, or a knockout placeholder such as "2nd place" or "Winner SF1".
    teamA: z.string(),
    teamB: z.string(),
  }),
});

// One JSON file per tournament in src/content/tournaments/. Past tournaments get a page at /tournaments/<file name>/.
const tournaments = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/tournaments' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      short: z.string(),
      league: z.string().optional(),
      location: z.string(),
      date: z.string(),
      // Year-month, used for ordering: "2025-08".
      when: z.string(),
      status: z.enum(['past', 'hosting', 'upcoming']),
      result: z.string().optional(),
      outcome: z.enum(['champions', 'runners-up', 'semifinal', 'participated']).optional(),
      playedAs: z.string().optional(),
      honours: z.array(z.object({ award: z.string(), player: z.string() })).default([]),
      summary: z.string(),
      // Ground and exact dates, shown under the summary on the tournament page.
      venue: z.string().optional(),
      captain: z.string().optional(),
      // Paragraphs for the tournament page. Leave empty to hide the "How it went" section.
      story: z.array(z.string()).default([]),
      // Extra headed sections after the story.
      more: z.array(z.object({ title: z.string(), paragraphs: z.array(z.string()) })).default([]),
      // Only real words, from someone who agreed to be quoted.
      quote: z.object({ text: z.string(), by: z.string() }).optional(),
      // Every team that played, ours first. Names match the scorecard. Leave out logo until we have the team's own file.
      // tile: the logo has a white background, so round its corners.
      teams: z.array(z.object({ name: z.string(), logo: image().optional(), tile: z.boolean().default(false) })).default([]),
      // The match that decided it. The winner goes first.
      scorecard: z.object({ teams: z.array(z.object({ name: z.string(), score: z.string() })).length(2), note: z.string() }).optional(),
      // Match lists, latest first, from CricClubs. squad: everyone who played.
      results: z
        .array(z.object({ title: z.string(), matches: z.array(z.object({ match: z.string(), result: z.string() })), squad: z.string().optional() }))
        .default([]),
      // Shows the results as a "Road to the title" near the top of the page, in place of the list at the bottom.
      road: z.boolean().default(false),
      // "Relive the final" (needs road and scorecard): the words between the scores. Only facts from the scorecards.
      relive: z
        .object({
          start: z.string(),
          run: z.string(),
          final: z.string(),
          margin: z.string(),
          heroes: z.array(z.object({ name: z.string(), note: z.string(), photo: image() })),
          photo: image(),
          photoAlt: z.string(),
          end: z.string(),
          endNote: z.string(),
        })
        .optional(),
      people: z.array(z.object({ name: z.string(), note: z.string(), photo: image() })).default([]),
      // position: CSS object-position, for photos that crop badly from the center.
      photos: z.array(z.object({ image: image(), alt: z.string(), caption: z.string(), position: z.string().optional() })).default([]),
      notes: z.array(z.string()).default([]),
      image: image().optional(),
      imageAlt: z.string().optional(),
      // The trophy we brought home, cut out of a real photo. It puts the tournament on a shelf in the trophy room.
      // The shelf edge hides the last few pixels, so crop the picture just above any grass or hands.
      trophy: z.object({ image: image(), alt: z.string(), line: z.string() }).optional(),
      cutout: image().optional(),
      participation: z.enum(['confirmed', 'planned']).optional(),
      draft: z.boolean().default(false),
    }),
});

export const collections = { teams, matches, tournaments };
