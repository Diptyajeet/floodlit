// The share card renderer cannot read woff2, so the three files it needs are unpacked once into assets/fonts (SIL Open Font License).
import fs from 'node:fs'; import wawoff from 'wawoff2';
fs.mkdirSync('assets/fonts', { recursive: true });
for (const s of ['latin', 'latin-ext', 'vietnamese']) fs.writeFileSync(`assets/fonts/barlow-condensed-${s}-600.ttf`, await wawoff.decompress(fs.readFileSync(`node_modules/@fontsource/barlow-condensed/files/barlow-condensed-${s}-600-normal.woff2`)));
fs.copyFileSync('node_modules/@fontsource/barlow-condensed/LICENSE', 'assets/fonts/LICENSE');
