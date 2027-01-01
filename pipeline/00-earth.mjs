// Turns the NASA Blue Marble and Black Marble originals into web-sized textures.
import sharp from 'sharp';
await Promise.all([
  ...[2048, 4096].map((w) => sharp('data/raw/nasa/day.jpg').resize(w, w / 2).webp({ quality: w > 3000 ? 74 : 70 }).toFile(`public/earth/day-${w}.webp`)),
  ...[2048, 4096].map((w) => sharp('data/raw/nasa/night.jpg').resize(w, w / 2).webp({ quality: w > 3000 ? 74 : 70 }).toFile(`public/earth/night-${w}.webp`)),
]);
