// Cuts one real Saturday out of the fixture files for Replay mode.
import fs from 'node:fs';
import { fromRow, rowsOn } from '../lib/providers/file';
const date = '2026-09-19';
const matches = rowsOn(date).filter((r) => r[6] && r[3]).map((r) => ({ match: fromRow(r), ht: r[7], goals: r[8] }));
fs.writeFileSync('public/data/replay.json', JSON.stringify({ date, title: 'Saturday 19 September 2026', source: 'openfootball', matches }));
console.log(matches.length, 'recorded matches,', matches.filter((m) => m.goals).length, 'with goal minutes');
