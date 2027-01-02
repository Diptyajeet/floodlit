// Turns one openfootball league file into the rows the site reads. Used by the full build and by the refresh.
import { parseFootballTxt } from './football-txt.mjs';
const roundName = (r) => r?.replace(/^(\d+)\. Round$/, 'Round $1').replace(/^(?:Regular Season|1st Phase) - /, 'Round ') ?? '';
/**
 * @param {string} league @param {string} text
 * @param {(name: string) => string | undefined} idOf the club's id for a name in this league's file
 * @returns {{ rows: any[][], unknown: string[], undated: string[], strangers: string[] }} strangers: club names we do not know
 */
export function leagueRows(league, text, idOf) {
  const { matches, unknown, undated } = parseFootballTxt(text), rows = [], strangers = new Set();
  for (const m of matches) {
    const h = idOf(m.home), a = idOf(m.away);
    if (!h) strangers.add(m.home); if (!a) strangers.add(m.away);
    if (h && a) rows.push([league, roundName(m.round), m.date, m.time ?? '', h, a, m.ft ?? null, m.ht ?? null, m.goals ? m.goals.map((g) => [g.side === 'home' ? 0 : 1, g.m, g.x]) : null, m.postponed ? 'P' : m.cancelled ? 'C' : '']);
  }
  return { rows, unknown, undated, strangers: [...strangers] };
}
