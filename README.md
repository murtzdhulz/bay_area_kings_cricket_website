# Bay Area Kings cricket website

One site for **Bay Area Kings**: the team, our journey, the tournaments we've played, and **CalCup 2027**, the T10 tournament we're hosting in the Bay Area on March 20–21, 2027.

This merges the earlier [Bay Area Kings site](https://bay-area-kings.pages.dev/) (content, results, photos) with the CalCup 2027 website (design, Astro setup). The look comes from the CalCup brand in the `calcup` design repo.

Built with [Astro](https://astro.build) and Tailwind CSS. It's a fully static site. Every push to `main` deploys to GitHub Pages:
**https://murtzdhulz.github.io/bay_area_kings_cricket_website/**

## Quick start

You need [Node.js](https://nodejs.org/) 22.23 or newer (`node -v`).

```bash
npm install      # once
npm run dev      # live preview at http://localhost:4321/bay_area_kings_cricket_website/
```

To see it on your phone, run `npm run dev -- --host` and open the **Network** URL on the same Wi-Fi. `npm run build` makes the production site in `dist/`.

## Site map

| Page | URL |
|---|---|
| Site address | `/` opens the CalCup 2027 section (`src/pages/index.astro` forwards visitors there) |
| Bay Area Kings home (with CalCup banner) | `/kings/` |
| Team roster | `/team/` |
| Our journey (timeline) | `/journey/` |
| Tournaments | `/tournaments/` |
| One page per past tournament | `/tournaments/chicago-2025/` etc. |
| Gallery | `/gallery/` |
| Support / sponsorship | `/support/` |
| CalCup 2027 section | `/tournaments/calcup-2027/` + `schedule/`, `teams/`, `format/`, `info/`, `partners/`, `register/` |

Pages inside the CalCup section get a second CalCup menu row and are titled "… · CalCup 2027".

## Edit the content

| File | What it controls |
|---|---|
| `src/data/site.ts` | Club details (Zelle, contact, sponsor tiers, `preview`, which keeps the site out of search results until launch), CalCup details (name, dates, venue and address, countdown, registration status, soundtrack) and both menus |
| `src/content/tournaments/<slug>.json` | One file per tournament. `status` is `past`, `hosting` or `upcoming`. Past ones get a page at `/tournaments/<slug>/`. Add paragraphs to `story` to replace the "write-up coming soon" box |
| `src/data/journey.ts` | The Journey timeline. Steps marked `draft: true` show "details to confirm" |
| `src/data/players.json` | Kings roster (from CricTrack). For a player who is also in a CalCup squad, set `calcup` to their name in `src/content/teams/`, and the Team page shows that photo and details. For anyone else, put a square `.webp` headshot in `src/assets/kings/players/` and set `photo` to its file name; without one they show initials |
| `src/data/gallery.ts` | Gallery photos and captions. Photos live in `src/assets/kings/` |
| `src/content/teams/<slug>.json` | The six CalCup teams and their squads. A team with `clubPage` links to a page on our site |
| `src/content/matches.json` | CalCup schedule, from the "CalCup Schedule" Google Sheet: 15 league matches, the semi-final and the final, with times and grounds (Anthony 1, Anthony 2). Knockout slots use placeholders such as "2nd place" and "Winner SF1" until the league is decided |
| `src/data/rules.ts`, `src/data/faqs.ts` | CalCup format, rules and FAQs (draft) |
| `src/data/partners.ts` | CalCup's presenting sponsor and partner (Phizenix, NACL) and the thank-you to Jumana Ben Ghadiali and Reza Ali Khan: the CalCup home's "With thanks" cards, the Partners page and the note on the Journey page. Photos live in `src/assets/partners/`. Use only the round NACL Sports Center badge for NACL |

If a content file has a mistake (missing field, misspelt status), `npm run build` stops and says which file and field.

### Checking the site against the designs

`design/` holds an Elyx design of every page, desktop and phone. Before pushing, run the **Check site against design** workflow in Elyx (`.agents/elyx/workflows/check-site-against-design.md`). It captures the built site with `scripts/capture-site.mjs` and lists every difference in wording, text size, color and layout. When you add a page, add it to the list at the top of that script and to both overview files in `design/`.

### Adding a tournament

Copy a file in `src/content/tournaments/`, rename it (e.g. `dallas-2027.json`), and fill in the fields. To add a photo, put it in `src/assets/kings/` and set `"image": "../../assets/kings/<file>"` plus `imageAlt`. When an upcoming tournament is done, change `status` to `past` and add `result`, `outcome` and `honours`.

## CalCup section: squads, photos, soundtrack and motion

- **Teams**: the six teams from the approved squad flyers (calcup repo, `2027/Final/Flyers/Squad flyers/`). Giants, Sharks, Valkyries and Warriors are the Bay Area teams; LA Royals and OC Titans are visiting, with `players` empty until their squads are announced.
- **Player details** (jersey number, role, batting hand and bowling style) come from the Roster tab of the "CalCup" Google Sheet. Squads are listed in the approved flyer order with the captain first. LA Royals and OC Titans are listed as they appear in the Roster.
- **Team logos**: each team has `crest` (the emblem on its own, the Mark) and `crestFull` (the full shield crest with the team name), both from `2027/Final/Logo/` in the calcup repo. `<Crest variant="full">` is used where the logo is shown big (team pages, team grids); the Mark stays in small spots such as match cards and the league table. LA Royals and OC Titans have one logo each. Kit renders are no longer shown.
- **Player photos** are square headshots in `src/assets/players/`, cropped from the "15 Player Profile Pictures" folder in the CalCup Google Drive. A player without a `photo` shows their initials.
- **Soundtrack**: `public/audio/calcup-soundtrack.mp3` is the CalCup Team Hero score (MP3, 128 kbps). The player (`src/components/Soundtrack.astro`) is on every page, Bay Area Kings and CalCup. The music starts when a visitor opens the site, or on their first tap, click or key press where the browser blocks sound until then. Pausing it is remembered on that device, so it doesn't start by itself again. The whole site uses Astro's `ClientRouter`, so the music keeps playing from page to page.
- **Motion** follows the Team Hero video: the hero logo builds itself (`src/components/HeroLogo.astro`, the approved logo split into letters, geometry unchanged), and sections fade up with `data-reveal`. It lives in the Motion section of `src/styles/global.css`, applies to CalCup pages only, and switches off for visitors who prefer reduced motion.
- **Page scripts** run once per visit because the whole site uses `ClientRouter`. Put page code inside `document.addEventListener('astro:page-load', ...)`, as the schedule filter, team search, gallery and Zelle copy button do.
- **Link previews**: CalCup pages use `public/og-calcup.png` (Saifee Burhani CalCup logo and dates); the rest of the site keeps `public/og.png`.

## Content rules carried over from the Kings site

- The Bay Area Dawoodi Bohra cricket association is a **proposed** next step. Don't describe it as official or incorporated.
- Houston 2026: Bay Area Kings players competed as **Taheri Royals**.
- Chicago 2026: the group photo includes **Bay Area Knights** players.
- Results are team-reported. Award names follow the approved sponsor flyer (v4.1).
- Team photos: web use confirmed by Aziz Khilawala on October 5, 2026.

## Deploying

`.github/workflows/deploy.yml` builds and publishes on every push to `main`. In the GitHub repo, **Settings → Pages → Source** must be set to **GitHub Actions** (one time).

For a custom domain later, set `site` in `astro.config.mjs` to the domain and remove `base`.
