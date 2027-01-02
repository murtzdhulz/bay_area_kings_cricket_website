# Bay Area Kings cricket website

One site for **Bay Area Kings**: the team, our journey, the tournaments we've played, and **CalCup 2027**, the T10 tournament we're hosting in the Bay Area on March 20–21, 2027.

This merges the earlier [Bay Area Kings site](https://bay-area-kings.pages.dev/) (content, results, photos) with the CalCup 2027 website (design, Astro setup). The look comes from the CalCup brand in the `calcup` design repo.

Built with [Astro](https://astro.build) and Tailwind CSS. It's a fully static site. Every push to `main` deploys to GitHub Pages:
**https://bayareakings.anjuman-e-jamali.com/**

## Quick start

You need [Node.js](https://nodejs.org/) 22.23 or newer (`node -v`).

```bash
npm install      # once
npm run dev      # live preview at http://localhost:4321/
```

To see it on your phone, run `npm run dev -- --host` and open the **Network** URL on the same Wi-Fi. `npm run build` makes the production site in `dist/`.

## Site map

| Page | URL |
|---|---|
| Bay Area Kings home (with CalCup banner) | `/` |
| Team roster | `/team/` |
| Our journey (timeline) | `/journey/` |
| Tournaments | `/tournaments/` |
| One page per past tournament | `/tournaments/chicago-2025/` etc. |
| Gallery | `/gallery/` |
| Support / sponsorship | `/support/` |
| CalCup 2027 section | `/calcup/` + `schedule/`, `teams/`, `format/`, `info/`, `partners/`, `register/` |

Pages inside the CalCup section get a second CalCup menu row and are titled "… · CalCup 2027".

## Edit the content

| File | What it controls |
|---|---|
| `src/data/site.ts` | Club details (Zelle, contact, sponsor tiers, `preview`, which hides the site from search results), CalCup details (name, dates, venue and address, countdown, registration status, soundtrack) and both menus |
| `src/content/tournaments/<slug>.json` | One file per tournament. `status` is `past`, `hosting` or `upcoming`. Past ones get a page at `/tournaments/<slug>/`. `story`, `scorecard`, `results`, `people`, `photos` and `quote` fill that page; with an empty `story`, "How it went" is hidden |
| `src/data/journey.ts` | The Journey timeline. Steps marked `draft: true` show "details to confirm" |
| `src/data/players.json` | Kings roster (from CricTrack). For a player who is also in a CalCup squad, set `calcup` to their name in `src/content/teams/`, and the Team page shows that photo and details. For anyone else, put a square `.webp` headshot in `src/assets/kings/players/` and set `photo` to its file name; without one they show initials. `batting` and `bowling` are optional there. The page shows everyone's photo and name, and tapping a player opens the rest, with a link to their CalCup card |
| `src/data/gallery.ts` | Gallery photos and captions. Photos live in `src/assets/kings/` |
| `src/content/teams/<slug>.json` | The six CalCup teams and their squads. A team with `clubPage` links to a page on our site |
| `src/content/matches.json` | CalCup schedule, from the "CalCup Schedule" Google Sheet: 15 league matches, the semi-final and the final, with times and grounds (Anthony 1, Anthony 2). Knockout slots use placeholders such as "2nd place" and "Winner SF1" until the league is decided |
| `src/data/rules.ts`, `src/data/faqs.ts` | CalCup format, rules and FAQs |
| `src/data/partners.ts` | CalCup's presenting sponsor and partner (Phizenix, NACL) and the thank-you to Jumana Ben Ghadiali and Reza Ali Khan: the CalCup home's "With thanks" cards, the Partners page and the note on the Journey page. Photos live in `src/assets/partners/`. Use only the round NACL Sports Center badge for NACL |

If a content file has a mistake (missing field, misspelt status), `npm run build` stops and says which file and field.

### Match day

From the evening of March 19 until the end of March 22, 2027 (`calcup.matchDays` in `src/data/site.ts`), the home page and the CalCup home open with what's on now, what's next, results and the league table. It follows the visitor's clock, so nothing needs switching on. The Schedule page keeps the scores afterwards.

Once those dates are over, the champions take over: their name under the trophy on the CalCup home, with the knockout scores and the final table, and wording such as "We hosted" in place of "We're hosting" on the other pages. Anything with the class `after-only` shows only then, and `after-off` only before. The winner comes from the same scores, so they need to stay in CalCup Scorer, or be copied into `src/data/scores.json`, for as long as the page should show them.

Scores come from [CalCup Scorer](https://github.com/mustansirlokhandwala/CalCupScorer) on their own. The app keeps a small public summary of every match (`matchSummaries` in its `calcup-2027` database), and `src/lib/scorer.ts` reads it every 30 seconds while the page is open, only for matches that could have changed. The site only reads; it can't change anything in the app. If the app's match ids or summary fields change, update that file. If scores can't be reached, the pages still show who is playing, by the schedule.

You only need `src/data/scores.json` to correct or add something. It goes on top of what the app says, by match id. For a semi-final or final decided by a Super Over, which the app records as a tie:

```json
{ "final": { "winner": "a" } }
```

`a` is the first team listed in the match. Use `"none"` for a match called off. If the app isn't used at all, a whole match looks like this, where `first` is the side that batted first and each side has runs, wickets and overs:

```json
{ "m01": { "first": "a", "a": [84, 5, "10"], "b": [79, 7, "10"], "done": true } }
```

To try it with made-up scores, run `PUBLIC_MATCHDAY_SAMPLE=1 npm run dev` and add a time to the address, such as `/calcup/?at=2027-03-20T11:20`. The made-up scores are never part of the live site.

### Checks before publishing

`npm run check` looks over the built site in `dist/`: broken links, missing files, pages without a title, description, main heading or photo description, a schedule that doesn't add up, and the league table and champion worked out from made-up scores. It runs on every pull request and again before every publish. If something is wrong, it says which page and what, and the live site stays as it was.

### Checking the site against the designs

`design/` holds an Elyx design of every page, desktop and phone. Before pushing, run the **Check site against design** workflow in Elyx (`.agents/elyx/workflows/check-site-against-design.md`). It captures the built site with `scripts/capture-site.mjs` and lists every difference in wording, text size, color and layout. When you add a page, add it to the list at the top of that script and to both overview files in `design/`.

### Adding a tournament

Copy a file in `src/content/tournaments/`, rename it (e.g. `dallas-2027.json`), and fill in the fields. To add a photo, put it in `src/assets/kings/` and set `"image": "../../assets/kings/<file>"` plus `imageAlt`. When an upcoming tournament is done, change `status` to `past` and add `result`, `outcome` and `honours`.

## CalCup section: squads, photos, soundtrack and motion

- **Teams**: the six teams from the approved squad flyers (calcup repo, `2027/Final/Flyers/Squad flyers/`). Giants, Sharks, Valkyries and Warriors are the Bay Area teams; LA Royals and OC Titans are visiting, with `players` empty until their squads are announced.
- **Player details** (jersey number, role, batting hand and bowling style) come from the Roster tab of the "CalCup" Google Sheet. Squads are listed in the approved flyer order with the captain first. LA Royals and OC Titans are listed as they appear in the Roster.
- **Team logos**: each team has `crest` (the emblem on its own, the Mark) and `crestFull` (the full shield crest with the team name), both from `2027/Final/Logo/` in the calcup repo. `<Crest variant="full">` is used where the logo is shown big (team pages, team grids); the Mark stays in small spots such as match cards and the league table. LA Royals and OC Titans have one logo each. Kit renders are no longer shown.
- **Player photos** are square headshots in `src/assets/players/`, cropped from the "15 Player Profile Pictures" folder in the CalCup Google Drive. A player without a `photo` shows their initials.
- **Relive the final**: a tournament with a `relive` section in its JSON file gets a scroll-through of its final (`ReliveFinal.astro`), using the scores already in `results` and `scorecard`.
- **Trophy room**: a tournament with a `trophy` in its JSON file gets a place on the shelf at the top of the Tournaments page (`TrophyRoom.astro`). The empty space is CalCup, for as long as its `status` is `hosting`. Each trophy is a cutout from a real photo; crop it just above any grass or hands at the base.
- **Cricket terms**: the explanations behind the dotted underlines are in `src/data/terms.ts`. In `rules.ts`, `term` names the word in that rule people can tap.
- **Two surprises**: tapping the logo on the CalCup home page takes the bails off (`Howzat.astro`), and the ball on the "page not found" page is a game (`lib/tap-ups.ts`).
- **Schedule on phones**: one day at a time, with tabs for Day 1, Day 2 and the table. It opens on the right day over the weekend. Picking one team shows both of its days.
- **Pick your team**: the Pick buttons on the CalCup home and team pages remember a visitor's team on their own device (`localStorage`, key `team`). `MyTeamStyles.astro` marks the page with it before it is drawn, `MyTeam.astro` is the "Your team" panel on the home page, and `lib/pick-team.ts` runs the sweep of colour. Gold stays the tournament's colour; the team only tints the header line, the page glow, its matches and its league row.
- **Player cards** open from the squad list on a team page (`PlayerCard.astro`). They use the taller photo in `portrait`: a 5:6 `.webp`, up to 840 x 1008, in `src/assets/player-cards/`. Without one the card uses the headshot. The picture people save or share is drawn on their own device, and `/calcup/teams/<team>/#<first-last>` opens a player's card directly.
- **Soundtrack**: `public/audio/calcup-soundtrack.mp3` is the CalCup Team Hero score (MP3, 128 kbps). The player (`src/components/Soundtrack.astro`) is on every page, Bay Area Kings and CalCup. The music starts when a visitor opens the site, or on their first tap, click or key press where the browser blocks sound until then. Pausing it is remembered on that device, so it doesn't start by itself or download again. On phones the player is just the round button. Scrolling down moves it out of the way (on laptops it folds into the round button) and scrolling up brings it back. The whole site uses Astro's `ClientRouter`, so the music keeps playing from page to page.
- **Instagram feed**: the "Latest from CalCup" section on the CalCup home shows the 8 newest posts from @bayareacalcup (6 on phones). See [Instagram feed](#instagram-feed).
- **Motion** follows the Team Hero video: the hero logo builds itself (`src/components/HeroLogo.astro`, the approved logo split into letters, geometry unchanged), and sections fade up with `data-reveal`. It lives in the Motion section of `src/styles/global.css`, applies to CalCup pages only, and switches off for visitors who prefer reduced motion.
- **Add to calendar**: the Schedule page links to `/calcup/calcup-2027.ics` and Google Calendar, and each team page to its own file (`/calcup/teams/giants.ics`). They are built from `src/content/matches.json` (`src/lib/calendar.ts`). A calendar that already saved the matches doesn't update by itself if the schedule changes.
- **Page scripts** run once per visit because the whole site uses `ClientRouter`. Put page code inside `document.addEventListener('astro:page-load', ...)`, as the schedule filter, team page, gallery and Zelle copy button do.
- **Link previews**: CalCup pages use `public/og-calcup.png` (Saifee Burhani CalCup logo and dates); the rest of the site keeps `public/og.png`.

## Gallery

`src/data/gallery.ts` lists the group and practice photos. Each tournament's other photos come from its file in `src/content/tournaments/`, so a photo added there shows up in the gallery too. Tapping a photo opens it full screen, with a dark blur of the same photo around it.

## Content rules carried over from the Kings site

- The Bay Area Dawoodi Bohra cricket association is a **proposed** next step. Don't describe it as official or incorporated.
- Houston 2026: Bay Area Kings players competed as **Taheri Royals**.
- Chicago 2026: the group photo includes **Bay Area Knights** players.
- Results are team-reported. Award names follow the approved sponsor flyer (v4.1).
- Team photos: web use confirmed by Aziz Khilawala on October 5, 2026.

## Instagram feed

`scripts/fetch-instagram.mjs` saves the newest posts before each build, and the deploy workflow runs every 4 hours to pick up new ones. Visitors load nothing from Instagram until they tap a post. Until the account is connected, the section is hidden.

**Connecting it (once).** @bayareacalcup must be a professional (Business or Creator) account.

1. At [developers.facebook.com](https://developers.facebook.com/), create an app and add the Instagram product, using **API setup with Instagram login**.
2. Add @bayareacalcup to the app and generate its access token. The feed only needs the `instagram_business_basic` permission.
3. In this repo: **Settings → Secrets and variables → Actions → New repository secret**, named `INSTAGRAM_TOKEN`. Never put the token in a file or a chat.
4. **Actions → Deploy to GitHub Pages → Run workflow.**

**Looking after it.** The token lasts 60 days and the script renews it weekly. If there are no fresh posts for a day, the site keeps the last ones and the workflow run is marked as failed, so GitHub sends an email. If the message says the access has expired, repeat steps 2 to 4. GitHub also pauses scheduled runs in a public repo after 60 days without a commit; turn them back on in the Actions tab.

## Search engines and AI tools

- The site has been open to search engines since December 2026. To hide it again, set `club.preview` in `src/data/site.ts` to `true`: that adds a "noindex" tag to every page and takes the sitemap out of `robots.txt`.
- `src/lib/schema.ts` holds the structured data: the club, CalCup, its matches, the squads and the FAQ. `src/pages/llms.txt.ts` writes a plain-text guide for AI tools at `/llms.txt`. Both are built from the same data as the pages.
- Tournament stories use their own photo when the link is shared.

## Visitor analytics

[Umami](https://cloud.umami.is) counts visitors on the live address only, without cookies. `src/layouts/Base.astro` loads its script, which reports page views, page speed and errors. `src/lib/track.ts` adds named events: links to other sites, directions, calls, Zelle copies, photos opened, questions opened, filters, the soundtrack, main buttons and how far people scroll. Never send personal details, such as the text typed in the player search.

## Deploying

`.github/workflows/deploy.yml` builds and publishes on every push to `main`, and every 4 hours for the Instagram feed. In the GitHub repo, **Settings → Pages → Source** must be set to **GitHub Actions** (one time).

The site uses the custom domain **bayareakings.anjuman-e-jamali.com**, set in **Settings → Pages → Custom domain**. Its DNS has a CNAME record pointing to `murtzdhulz.github.io`. If the domain changes, update it there and in `site` in `astro.config.mjs`.
