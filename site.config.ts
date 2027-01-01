export const site = {
  name: 'Floodlit',
  tagline: 'A living globe of world football',
  credit: 'Diptyajeet',
  favouriteClub: null as string | null,
  /** Public address, used for share images and the sitemap. Set NEXT_PUBLIC_SITE_URL when deploying. */
  url: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3417',
};
