# Handoff

Branch: `main`. The code is on GitHub at https://github.com/Diptyajeet/floodlit. The site is online at https://floodlit-orcin.vercel.app, without live scores.

## 1. How to run it
`npm install`, then `npm run dev`, then open http://localhost:3417. `npm run check` tests everything. To put it online, follow `DEPLOY.md`.

## 2. What was built
- 7,540 stadiums in 211 countries and territories: 40 with a full story, 2,943 with good facts, 4,557 with a name and place.
- 17 leagues and 291 clubs, with 4,635 fixtures: 4,548 from openfootball and 87 from the hand-checked Indian Super League list.
- All seven Core features, all seven Grand features and all five Delight features.
- 40 stadium stories and 74 atlas lines. Their numbers, dates and names were compared by a script with the saved text of the source each one names.

## 3. What was skipped, and why
See `BLOCKED.md`. In short: live scores have not been seen with a real key, there is no women's football filter, and there is no API-Football adapter.

## 4. What only you can do, in order
1. **Add the live score key.** Get a free key at https://www.football-data.org/client/register. Type it into `.env.local` after `FOOTBALL_DATA_KEY=` and restart. Never paste it into a chat.
2. **Compare ten matches by hand** on a day with football: score, minute and ground against the league's own site.
3. **Read the key provider's current terms**, and the OpenFreeMap 18+ rule, before publishing. Then follow `DEPLOY.md`.
4. **Choose a licence for your code.** Until you add a `LICENSE` file, all rights stay with you.
5. **Update the Indian fixture list** when the league changes a date, and when it sets the six last-round dates:
   - Open `data/fixtures/isl-2026-27.json`. Each match is one line.
   - Change `date` and `time` (India time), or copy a line for a new match. Give it a new `id`, a source and today's `checkedOn`.
   - Run `npm run fixtures:check`, then restart or deploy again.
   - Do not run `pipeline/07-isl.mjs` afterwards: it writes the original list again.
6. **A paid key later:** for football-data.org's live scores plan, put the new key in the same place and add `FOOTBALL_DATA_PLAN=livescores`. For another provider, write one adapter like `lib/providers/football-data.ts` and connect it in `service.ts`.

## 5. Weak points, and facts worth a human check
- **Indian Super League, second phase:** most matches rest on one published list. 11 were confirmed by a second.
- **Results for most leagues stop around 20 September 2026**, except the Premier League, Bundesliga, Eredivisie and Brasileirão, because openfootball has published none since. The refresh runs twice a week and takes them when they appear.
- **Stories lean on Wikipedia.** Check first: the Rose Bowl capacity (sources say 89,702 or 81,258), the Accra disaster's number of victims (126 or 127), and La Bombonera's record crowd, which has no date.
- **Capacities of ordinary grounds** come from Wikidata, and some are old.
- **The World Cup pages cover the men's tournaments only.**
- **The close-up map has no day and night shading**, and needs the OpenFreeMap service to be up.
- **The daily game's answer** can be found by someone who reads the browser code.
- **Speed:** Lighthouse, phone setting, one run per page on this computer: text pages 97 to 100, pages with a globe 76 to 82, accessibility 100 on all eight pages measured.

## 6. For a résumé
- Built Floodlit, a Next.js and TypeScript website that maps 7,540 football stadiums on an interactive WebGL globe with real-time sunlight and fixtures for 17 leagues.
- Designed a provider layer with caching, a call budget and fallbacks, so that the site works without an API key and never shows a guessed score.
- Tested it with unit tests and browser tests in Chromium, Firefox and WebKit, held a median of 60 frames a second with 300 lit stadiums on my computer, and reached a Lighthouse accessibility score of 100 on the pages measured.
