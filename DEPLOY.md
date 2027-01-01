# Putting Floodlit online

Nothing has been published. These are the steps for when you want to.

**Before you start**
- OpenFreeMap, which draws the close-up map, says that whoever builds it into a site must be 18 or older. Check that this fits you, or ask an adult to be the operator.
- Vercel's free plan is for non-commercial sites. Floodlit is one, as long as it has no ads or sales.
- football-data.org's terms page could not be opened on 1 January 2027. Read their current terms before showing their data to the public.

**1. Put the code on GitHub**
1. Create an empty repository at https://github.com/new, without a README.
2. In this folder, run these, with your own address in the first one:
   ```
   git remote add origin https://github.com/YOUR-NAME/floodlit.git
   git push -u origin build/floodlit
   ```
3. On GitHub, make `build/floodlit` the default branch, or merge it into `main`.

**2. Deploy on Vercel**
1. Open https://vercel.com/new and import the repository. Vercel finds Next.js by itself; change no build setting.
2. Under Environment Variables, add `FOOTBALL_DATA_KEY` for Production only. Type the key there yourself. Leave it out to run without live scores.
3. Add `NEXT_PUBLIC_SITE_URL` with the final address, for example `https://floodlit.vercel.app`. The sitemap and the share pictures use it. If Vercel gives you another address, correct it and deploy again.
4. Press Deploy.

**3. Check the address you get**
- `/` shows the globe, `/matches` shows today's list, `/api/card/site/home` shows a picture.
- Open `/sitemap.xml` and make sure that the addresses start with your real domain.

**About the call limit:** each server copy counts its own calls to football-data.org and uses at most half of the free limit of 10 a minute. The shared cache lets one call serve every visitor. Watch the first busy Saturday in the logs; if "rate-limited" appears, lower `perMinute` in `lib/providers/service.ts`.
