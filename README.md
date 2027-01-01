# Floodlit

A living globe of world football. Stadiums light up where football is being played, under the real day and night of the Earth. Click a ground that is lit to see who is playing. Click a dark one and read its story.

![The globe during a recorded Saturday](docs/globe.webp)

| Stadium page | Step inside | Phone |
|---|---|---|
| ![La Bombonera](docs/stadium.webp) | ![Inside Camp Nou](docs/inside.webp) | ![Phone](docs/phone.webp) |

## What is in it

- **Globe**: 7,540 stadiums in 211 countries and territories, real sunlight, and fixtures for 17 leagues.
- **Match card, match list, search, filters, day bar**: every one also works without a globe.
- **Replay**: a real recorded Saturday, 19 September 2026. Always labelled as a replay.
- **40 stadium stories**, with a source beside every fact.
- **Atlas**: 23 men's World Cups, 24 derbies, 15 extreme grounds.
- **My club** with a calendar file, away trips, a log of visited grounds, a daily guessing game, a 3D view, share cards, crowd sound and a wall mode.

## Run it

You need Node 22.12 or newer.

```
npm install
npm run dev
```

Open http://localhost:3417. It works without any key. To switch on live scores, copy `.env.example` to `.env.local` and type a free key from [football-data.org](https://www.football-data.org/client/register) into it.

| Command | What it does |
|---|---|
| `npm run build`, then `npm start` | The production version, on port 3417 |
| `npm run check` | Types, lint, fixtures, build, unit tests and browser tests. Needs `npx playwright install` once. |
| `npm run fixtures:check` | Looks for mistakes in the fixture files |
| `npm run stories:check` | Compares each number, date and name with the saved source texts. Needs `data/raw`, which the scripts in `pipeline/` download. |

If the shared Playwright Firefox does not start, install one inside the project: set `PLAYWRIGHT_BROWSERS_PATH` to `logs/browsers`, run `npx playwright install firefox`, then unset it. Or point `FLOODLIT_FIREFOX` at another copy.

## How it fits together

```mermaid
flowchart LR
  OF[openfootball and ISL files] --> P
  FD[football-data.org, with a key] --> B[Call budget] --> P
  RE[Recorded Saturday] --> C
  P[Provider service, cached] --> API[/api/fixtures and /api/live/]
  API --> C[Browser]
  C --> S[stadiumState: one pure function]
  S --> G[Globe]
  S --> L[List and card]
  PL[pipeline/] --> D[(Stadiums, stories, atlas)] --> C
```

- `lib/football/stadiumState.ts` decides what a ground looks like. The globe, the list and the card all use it, so they cannot disagree.
- `lib/providers/` holds the sources. The key stays on the server.
- `components/globe/` draws the Earth with MapLibre and its own shaders. `lib/astro/sun.ts` works out the sunlight.
- `pipeline/` builds the data files. `data/SOURCES.md` lists each source and its terms.

**One rule runs through it all:** a fixture turns the lights on, but only real score data shows a score. The clock alone never makes a match "live" or "finished".

## Credits

Made by Diptyajeet. Non-commercial, and not linked to any club, league or federation. Data and pictures: openfootball, football-data.org, Wikidata, Wikipedia (CC BY-SA 4.0), GeoNames (CC BY 4.0), Natural Earth, NASA Earth Observatory, OpenFreeMap, OpenMapTiles and OpenStreetMap contributors (ODbL). Typefaces: Barlow Condensed and Inter (SIL Open Font License). Details are on the About page and in `data/SOURCES.md`.
