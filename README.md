# Floodlit

**A living globe of world football.** Stadiums light up where football is being played, under the real day and night of the Earth. Open a lit ground to see who is playing, or a dark one to read its story.

**[Visit the live site → floodlit-orcin.vercel.app](https://floodlit-orcin.vercel.app)**

![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![MapLibre GL](https://img.shields.io/badge/MapLibre_GL-WebGL-396cb2)
![Tested with Vitest and Playwright](https://img.shields.io/badge/Tested_with-Vitest_%2B_Playwright-2ea44f)

[![The globe during the replay of Saturday 19 September 2026, with 26 matches in play](docs/globe.webp)](https://floodlit-orcin.vercel.app)

[Features](#features) · [Getting started](#getting-started) · [Configuration](#configuration) · [Architecture](#architecture) · [Testing](#testing) · [Limitations](#known-limitations) · [Credits](#data-and-credits)

## Features

**Explore the globe**
- A realistic Earth with mountains, sun on the sea, city lights, a glowing atmosphere and real clouds from one day
- 7,540 stadiums in 211 countries and territories, with sunlight worked out from the real position of the sun
- Fixtures for 17 leagues, including the Premier League, La Liga, the Brasileirão and the Indian Super League
- Club badges in each club's own colours, and national flags, on the globe, in the lists and inside the 3D stadiums
- Search, filters, match cards and a day bar for moving through time
- Replay of a real recorded Saturday, always labelled as a replay
- Fly down from space to the real streets around a ground, or let it surprise you with one
- A full match list, so everything can be used without the globe

**Read about the grounds**
- 40 stadium stories, with a source beside each fact
- An atlas of 23 men's World Cups, 24 derbies and 15 extreme grounds
- A 3D model of each of them by day and by night, with views from the air, the stands and the pitch

**Make it yours**
- Follow a club, download its fixtures as a calendar file and see its away trips
- Keep a log of the grounds you have visited
- Play a daily game: guess the ground
- Share cards, crowd sound and a wall mode for big screens

![The real streets around the Maracanã, with the stadium in gold](docs/streets.webp)

| Stadium page | Step inside | On a phone |
|:---:|:---:|:---:|
| ![Stadium page for La Bombonera](docs/stadium.webp) | ![3D view from inside Camp Nou](docs/inside.webp) | ![Floodlit on a phone](docs/phone.webp) |

## Getting started

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/Diptyajeet/floodlit.git
cd floodlit
npm install
npm run dev
```

Open <http://localhost:3417>. No API key is needed: fixtures, stories and the replay all work without one.

## Configuration

Live scores are optional. To turn them on, copy `.env.example` to `.env.local`, add a free key from [football-data.org](https://www.football-data.org/client/register) and restart.

| Variable | Required | Purpose |
|---|---|---|
| `FOOTBALL_DATA_KEY` | No | Turns on scores from football-data.org. Used only on the server. |
| `FOOTBALL_DATA_PLAN` | No | Set to `livescores` if the key has that paid plan. |
| `NEXT_PUBLIC_SITE_URL` | When deployed | The public address, used by the sitemap and share images. |

`.env.local` is ignored by Git. [DEPLOY.md](DEPLOY.md) explains how the site is deployed with Vercel.

## Architecture

```mermaid
flowchart LR
  subgraph Sources
    OF["Fixture files<br/>openfootball, OpenLigaDB, ISL"]
    FD["football-data.org<br/>optional key"]
  end
  subgraph Server
    B["Call budget"] --> P["Provider service<br/>shared cache"]
    P --> API["/api/fixtures<br/>/api/live"]
  end
  subgraph Browser
    S["stadiumState<br/>one pure function"] --> G["Globe"]
    S --> L["Match list and card"]
  end
  OF --> P
  FD --> B
  API --> S
  RE["Recorded Saturday"] --> S
```

**Fresh fixtures**

Every Monday and Thursday a [GitHub Action](.github/workflows/refresh-fixtures.yml) fetches the newest openfootball files, and newer results for the Premier League, Bundesliga and Eredivisie from OpenLigaDB. Each league is checked alone: one that loses results, names an unknown club or cannot be read keeps its old data. A change is published only after the type checks, build and unit tests pass.

**Design decisions**

- **No guessed scores.** A fixture can turn the lights on, but only real score data can show a score. The clock alone never marks a match as live or finished.
- **One source of truth.** A single pure function, `stadiumState`, decides what every ground looks like, so the globe, list and card cannot disagree.
- **Careful with the data provider.** Visitors share cached answers, each server uses at most half of the provider's call limit, and the last good answer is kept if the provider fails.
- **Checked content.** Stories and atlas entries were compared by a script with the saved text of the sources they name.

**Project structure**

| Path | Contents |
|---|---|
| `app/` | Pages and API routes (Next.js App Router) |
| `components/` | Globe and shaders, match interface, stadium pages |
| `lib/football/` | Match states, time and venue rules |
| `lib/providers/` | Data sources, cache and call budget |
| `lib/astro/` | Position of the sun |
| `data/` | Stadiums, clubs, fixtures and stories, with [their sources](data/SOURCES.md) |
| `pipeline/` | Scripts that build and check the data |
| `tests/` | Unit and browser tests |

## Testing

```bash
npx playwright install   # once, for the browser tests
npm run check
```

`npm run check` runs every check below except `stories:check`.

| Command | What it does |
|---|---|
| `npx tsc --noEmit` | Type checks |
| `npm run lint` | ESLint |
| `npm run build` | Production build. `npm start` then serves it on port 3417. |
| `npm test` | Unit tests, which also search the build for leaked keys. Build first. |
| `npm run test:e2e` | Browser tests in Chromium, Firefox, WebKit and at phone size. Build first. |
| `npm run fixtures:check` | Looks for mistakes in the fixture files |
| `npm run fixtures:refresh` | Fetches newer fixtures and results, and refuses a league that looks wrong. Add `-- --dry` to only see the report. |
| `npm run stories:check` | Compares stories with their saved sources. Needs `data/raw`, which the pipeline scripts download. |

If Playwright's shared Firefox does not start, install a copy inside the project: set `PLAYWRIGHT_BROWSERS_PATH` to `logs/browsers`, run `npx playwright install firefox`, then unset it. You can also point `FLOODLIT_FIREFOX` at another copy.

Measured on one development computer on 1 January 2027, with one Lighthouse run per page on the phone setting:

| Measure | Result |
|---|---|
| Globe with 300 lit stadiums | 16.7 ms median frame, about 60 frames a second |
| Lighthouse performance | 97–100 on text pages, 76–82 on pages with a globe |
| Lighthouse accessibility | 100 on all 8 pages measured |

## Known limitations

- The football-data.org connection has been tested with made-up answers, not yet with a real key.
- The live site runs without a key for now, so it shows fixtures but no live scores.
- Without a key, results come from openfootball, and from OpenLigaDB for the Premier League, Bundesliga and Eredivisie. On 2 January 2027 most other leagues had none later than 20 September 2026. Their later matches say "Result not available yet".
- Most fixtures in the second phase of the Indian Super League rest on one published list.
- Women's competitions are not covered, because no suitable free fixture source was found.

[BLOCKED.md](BLOCKED.md) has the full list, and [DECISIONS.md](DECISIONS.md) records why things were built this way.

## Data and credits

Floodlit is non-commercial and is not linked to any club, league or federation.

- **Football:** [openfootball](https://github.com/openfootball), [football-data.org](https://www.football-data.org), [OpenLigaDB](https://www.openligadb.de) ([ODbL](https://opendatacommons.org/licenses/odbl/1-0/))
- **Flags:** [flag-icons](https://github.com/lipis/flag-icons) (MIT)
- **Places and facts:** [Wikidata](https://www.wikidata.org), [Wikipedia](https://www.wikipedia.org) (CC BY-SA 4.0), [GeoNames](https://www.geonames.org) (CC BY 4.0), [Natural Earth](https://www.naturalearthdata.com)
- **Maps and images:** NASA Earth Observatory, [OpenFreeMap](https://openfreemap.org), [OpenMapTiles](https://openmaptiles.org), © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL)
- **Typefaces:** Barlow Condensed and Inter (SIL Open Font License)

Sources and terms are listed in full in [data/SOURCES.md](data/SOURCES.md).

## Licence

No licence has been chosen for the code yet, so all rights are reserved. Third-party data and typefaces keep their own licences. `data/fixtures/openligadb.json` is under the [ODbL](data/fixtures/OPENLIGADB-LICENCE.md).

## Author

Made by [Diptyajeet](https://github.com/Diptyajeet).
