// npm run check: everything that must be true before a release. Independent steps run side by side.
import { spawn } from 'node:child_process';
const run = (name, cmd) => new Promise((ok) => { const t = Date.now(), p = spawn(cmd, { shell: true }); let out = ''; p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d)); p.on('close', (code) => { console.log(`${code ? 'FAILED' : 'ok'}  ${name} (${((Date.now() - t) / 1000).toFixed(0)} s)`); if (code) console.log(out.split('\n').slice(-60).join('\n')); ok(!code); }); });
const stage = async (jobs) => { if (!(await Promise.all(jobs.map(([n, c]) => run(n, c)))).every(Boolean)) process.exit(1); };
await stage([['types', 'npx tsc --noEmit'], ['lint', 'npx eslint .'], ['fixtures', 'npm run -s fixtures:check']]);
await stage([['build, with every story checked against its schema', 'npm run -s build']]);
await stage([['unit tests, including the search for secrets in the build', 'npx vitest run'], ...(process.argv.includes('--no-browser') ? [] : [['browser tests', 'npx playwright test']])]);
console.log('Everything passed.');
