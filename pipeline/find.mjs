// find words in saved articles: node pipeline/find.mjs "Camp Nou" "reopen|45,401" [max]
import fs from 'node:fs';
const [, , who, re, max = 12] = process.argv, rx = new RegExp(re, 'i'); const P = JSON.parse(fs.readFileSync('data/raw/pages.json', 'utf8'));
const all = [...fs.readdirSync('data/raw/stories').map((f) => JSON.parse(fs.readFileSync(`data/raw/stories/${f}`, 'utf8'))), ...Object.values(P)];
for (const j of all.filter((x) => x.page?.toLowerCase() === who.toLowerCase() || (x.page?.toLowerCase().startsWith(who.toLowerCase()) && who.length > 5))) { let n = 0; console.log('##', j.page); for (const s of (j.text ?? '').split(/\n|(?<=[.!?])\s+(?=[A-Z])/)) if (rx.test(s) && n++ < max) console.log('-', s.trim().slice(0, 380)); }
