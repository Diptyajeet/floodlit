// Lays OpenLigaDB's facts over the openfootball rows. Pure, and shared by the site and the refresh, so both see the same result.
/**
 * Extra rows are [league, home, away, date, time, ft]. Half-time scores are never taken: some of theirs are 0-0 only because nobody filled them in. A score that openfootball already has always stays.
 * Rows that took something from OpenLigaDB end with the mark 'L'.
 * @param {any[][]} rows @param {any[][]} extra @returns {any[][]}
 */
export function overlay(rows, extra) {
  const by = new Map(extra.map((e) => [`${e[0]}|${e[1]}|${e[2]}`, e]));
  return rows.map((r) => {
    const e = by.get(`${r[0]}|${r[4]}|${r[5]}`); if (!e || r[6] || (!e[5] && e[3] === r[2] && e[4] === r[3])) return r;
    return [r[0], r[1], e[3], e[4], r[4], r[5], e[5], null, null, '', 'L'];
  });
}
