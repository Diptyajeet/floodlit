import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
const walk = (d: string): string[] => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : []);
const key = /^FOOTBALL_DATA_KEY=(.+)$/m.exec(fs.existsSync('.env.local') ? fs.readFileSync('.env.local', 'utf8') : '')?.[1]?.trim() || process.env.FOOTBALL_DATA_KEY?.trim();
const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter((f) => f && fs.existsSync(f));
const text = (f: string) => fs.readFileSync(f).toString('latin1');
describe('secrets', () => {
  it('keeps key files out of Git', () => { expect(tracked.filter((f) => /(^|\/)\.env/.test(f) && f !== '.env.example')).toEqual([]); expect(fs.readFileSync('.env.example', 'utf8')).toMatch(/^FOOTBALL_DATA_KEY=\s*$/m); });
  it('has no key in tracked files or in what the browser receives', () => {
    const sent = walk('.next/static'), bad: string[] = [];
    for (const f of sent) { const t = text(f); if (t.includes('FOOTBALL_DATA_KEY') || t.includes('X-Auth-Token') || (key && t.includes(key))) bad.push(f); }
    if (key) for (const f of tracked) if (text(f).includes(key)) bad.push(f);
    expect(bad).toEqual([]);
  });
  it('has no private key or token patterns in tracked source', () => { const p = /-----BEGIN [A-Z ]*PRIVATE KEY|ghp_[A-Za-z0-9]{30}|sk-[A-Za-z0-9]{32}|AKIA[0-9A-Z]{16}/; expect(tracked.filter((f) => /\.(ts|tsx|mjs|js|json|md|ps1|sh)$/.test(f) && !f.startsWith('data/') && f !== 'package-lock.json' && p.test(text(f)))).toEqual([]); });
});
