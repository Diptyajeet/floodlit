# Decisions

- Phase 0 questions were asked as four grouped questions, because the question tool takes four at a time. All ten are covered.
- Runner test passed
- **openfootball added as a source.** It is public domain and holds 16 leagues of 2026-27. It lets the big leagues light up without any key. Its results stop around September 2026, so later past matches say "Result not available yet".
- **No API-Football adapter.** There is no key to test it with, and an untested feature must not ship. The adapter interface is ready for it.
- **Replay plays a real recorded Saturday (19 September 2026), not an invented one.** 14 of its 61 matches have recorded goal minutes. The others show a score only at half-time and full time.
- **Importance without a league table is scaled up by 100/85**, because those 15 points are unknowable rather than zero.
- **Club home grounds were cross-checked** between Wikidata and Wikipedia: 263 of 291 agreed, the rest were settled one by one in `pipeline/home-overrides.json`.
- **Casa Pia and Alverca** have no confirmable ground, so their matches sit at the city with "Venue not confirmed".
- **TypeScript 6 and ESLint 9** are used instead of 7 and 10 until the Next.js lint packages support them.
- **Each server instance has its own memory cache.** On Vercel the shared CDN cache (`s-maxage`) is what makes one upstream call serve everyone.
- **Country names follow the football associations**, for example IR Iran and Korea Republic, as the brief asks.
- **No photographs.** Each ground is drawn from its capacity, tiers, roof and outline, and the page says that it is not a replica.
- **Rules for the React Compiler are off in ESLint**, because the compiler is not used. The ordinary hook rules are errors.
- **Small globes start after the page has settled and have no night texture**, which makes the atlas pages faster.
- **1950 has no final** in the World Cup pages, because that tournament ended with a group.
