// Reads openfootball's Football.TXT league files. Unknown lines are reported, never guessed.
const MON = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
const pad = (n) => String(n).padStart(2, '0');

export function parseFootballTxt(text) {
  const matches = [], unknown = [], undated = [];
  let year = 0, lastMonth = 0, date = null, time = null, round = null, goals = null, goalOwner = null;
  const closeGoals = () => {
    if (goals && goalOwner?.ft) {
      const [h, a] = goals.replace(/^\s*\(?/, '').replace(/\)\s*$/, '').split(';');
      const read = (s, blankSide) => blankSide ? [] : [...(s ?? '').matchAll(/(\d+)(?:\+(\d+))?'/g)].map((m) => [Number(m[1]), Number(m[2] ?? 0)]);
      const hs = goalOwner.ft[0], as = goalOwner.ft[1];
      const two = goals.includes(';');
      const gh = two ? read(h) : hs > 0 && as === 0 ? read(h) : [];
      const ga = two ? read(a) : as > 0 && hs === 0 ? read(h) : [];
      if (gh.length === hs && ga.length === as) goalOwner.goals = [...gh.map(([m, x]) => ({ side: 'home', m, x })), ...ga.map(([m, x]) => ({ side: 'away', m, x }))].sort((p, q) => p.m - q.m || p.x - q.x);
    }
    goals = null; goalOwner = null;
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) { continue; }
    if (goals !== null || (line.startsWith('(') && matches.length)) {
      if (goals === null) { goals = ''; goalOwner = matches.at(-1); }
      goals += ' ' + line;
      if ((goals.match(/\(/g) ?? []).length <= (goals.match(/\)/g) ?? []).length) closeGoals();
      continue;
    }
    if (/^[#=]/.test(line)) continue;
    if (line.startsWith('▪') || line.startsWith('»')) { round = line.slice(1).trim(); time = null; date = null; continue; }
    const d = line.match(/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+([A-Z][a-z]{2})\s+(\d{1,2})(?:\s+(\d{4}))?$/);
    if (d) {
      const m = MON[d[1]];
      if (d[3]) year = Number(d[3]); else if (lastMonth >= 11 && m <= 2) year += 1; else if (lastMonth && lastMonth <= 2 && m >= 11) year -= 1;
      lastMonth = m; date = `${year}-${pad(m)}-${pad(Number(d[2]))}`; time = null; continue;
    }
    if (/^TBC\b/.test(line)) { date = null; time = null; continue; }
    let rest = line.replace(/\s*\(\*\)/, '');
    if (/^--:--\s+/.test(rest)) { time = null; rest = rest.replace(/^--:--\s+/, ''); }
    const t = rest.match(/^(\d{1,2})[:.](\d{2})\s+/);
    if (t) { time = `${pad(t[1])}:${t[2]}`; rest = rest.slice(t[0].length); }
    const postponed = /\[postponed\]/i.test(rest), cancelled = /\[(cancelled|annulled)\]/i.test(rest);
    const note = /\[[^\]]+\]/.exec(rest)?.[0];
    rest = rest.replace(/\[[^\]]+\]/g, '').trim();
    let m = rest.match(/^(.+?)\s+v\s+(.+?)(?:\s{1,}(\d+)-(\d+)(?:\s+\((\d+)-(\d+)\))?)?$/);
    if (!m) { const r = rest.match(/^(.+?)\s{1,}(\d+)-(\d+)(?:\s+\((\d+)-(\d+)\))?\s{1,}(.+)$/); if (r) m = [r[0], r[1], r[6], r[2], r[3], r[4], r[5]]; }
    if (!m) { unknown.push(line); continue; }
    // A round without a date line has no published dates yet. It must not inherit the date of the round before it.
    if (!date) { undated.push(line); continue; }
    matches.push({ round, date, time, home: m[1].trim(), away: m[2].trim(), ...(m[3] !== undefined ? { ft: [Number(m[3]), Number(m[4])] } : {}), ...(m[5] !== undefined ? { ht: [Number(m[5]), Number(m[6])] } : {}), ...(postponed ? { postponed } : {}), ...(cancelled ? { cancelled } : {}), ...(note && !postponed && !cancelled ? { note } : {}) });
  }
  return { matches, unknown, undated };
}
