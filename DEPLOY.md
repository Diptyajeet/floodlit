# Putting Floodlit online

The site is online at https://floodlit-orcin.vercel.app. Every push to `main` on GitHub updates it. These notes explain the setup, and how to repeat it elsewhere.

**Before you start**
- OpenFreeMap, which draws the close-up map, says that whoever builds it into a site must be 18 or older. Check that this fits you, or ask an adult to be the operator.
- Vercel's free plan is for non-commercial sites. Floodlit is one, as long as it has no ads or sales.
- football-data.org's terms page could not be opened on 1 January 2027. Read their current terms before showing their data to the public.

**1. The code on GitHub**

Done: https://github.com/Diptyajeet/floodlit, branch `main`. Send later changes with `git push`.

**Still to do: live scores.** After reading football-data.org's terms, open the `floodlit` project on Vercel, then Settings, Environment Variables. Add `FOOTBALL_DATA_KEY` for Production only, type the key there yourself, and redeploy.

**2. Deploy on Vercel**
1. Open https://vercel.com/new and import the repository. Vercel finds Next.js by itself; change no build setting.
2. Under Environment Variables, add `FOOTBALL_DATA_KEY` for Production only. Type the key there yourself. Leave it out to run without live scores.
3. Add `NEXT_PUBLIC_SITE_URL` with the final address, for example `https://floodlit.vercel.app`. The sitemap and the share pictures use it. If Vercel gives you another address, correct it and deploy again.
4. Press Deploy.

**3. Check the address you get**
- `/` shows the globe, `/matches` shows today's list, `/api/card/site/home` shows a picture.
- Open `/sitemap.xml` and make sure that the addresses start with your real domain.

**About the call limit:** each server copy counts its own calls to football-data.org and uses at most half of the free limit of 10 a minute. The shared cache lets one call serve every visitor. Watch the first busy Saturday in the logs; if "rate-limited" appears, lower `perMinute` in `lib/providers/service.ts`.

**Automatic fixtures**

The action "Refresh fixtures" runs every Monday and Thursday at 06:17 UTC and pushes to `main` only when something changed and the checks passed. That push updates the site.
- To run it by hand: GitHub, Actions, Refresh fixtures, Run workflow. Tick "Only report" to change nothing.
- If a league is refused, the run fails and its page says why. The other leagues are still updated.
- GitHub pauses scheduled actions in a public repository after 60 days without activity. Press "Enable workflow" on the same page to start it again.
- To stop it, press "Disable workflow" there.
- For a new season, change the file names in `pipeline/leagues.mjs` and the season and team numbers in `pipeline/openligadb.mjs`, and check the grounds of new clubs.
