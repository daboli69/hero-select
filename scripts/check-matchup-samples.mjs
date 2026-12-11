// Diagnostic only. The two published rolling windows share matches.
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {recommend} from '../dist/recommend.mjs';

const [frozenDist, earlierFile, laterFile] = process.argv.slice(2);
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const frozen = path.resolve(frozenDist);
const {DATA_SOURCES} = await import(pathToFileURL(path.join(frozen, 'recommend.mjs')));
const {heroes, enemyHeroes} = read(path.join(frozen, 'catalog.json'));
const earlier = read(earlierFile);
const later = read(laterFile);
const rank = earlier.division.toLowerCase();
if (later.division !== earlier.division || later.statCategory !== earlier.statCategory ||
    earlier.statCategory !== '5V5' || earlier.generatedAt >= later.generatedAt ||
    DATA_SOURCES.community.ranks[rank]?.generatedAt !== earlier.generatedAt) {
  throw new Error('Supply a matching frozen 5v5 model and two chronologically ordered slices of its rank.');
}

const normalize = s => s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');
const keys = new Map(enemyHeroes.map(hero => [normalize(hero.key), hero.key]));
const ids = new Map(earlier.current.map(row => [row.hero_id, keys.get(normalize(row.hero_raw_name))]));

function matchupRows(slice) {
  const result = new Map();
  for (const row of slice.counters) {
    const enemy = ids.get(row.opponent_hero_id);
    const candidate = ids.get(row.hero_id);
    if (!enemy || !candidate || enemy === candidate || row.game_type !== 'All' ||
        row.total_matches < 200 || !Number.isFinite(row.win_rate)) continue;
    if (!result.has(enemy)) result.set(enemy, new Map());
    result.get(enemy).set(candidate, {rate: row.win_rate, count: row.total_matches});
  }
  return result;
}

const train = matchupRows(earlier);
const check = matchupRows(later);
const groups = [];
let minimumCount = Infinity;
let maximumCount = 0;
for (const [enemy, priorRows] of train) {
  const targetRows = check.get(enemy);
  if (!targetRows) continue;
  const totals = {comparisons: 0, baseline: 0, candidate: 0};
  for (const role of ['damage', 'support']) {
    const state = {role, rank, map: 'kings-row', region: 'americas', platform: 'pc', queue: '5v5'};
    const {picks} = recommend({state, heroes, comp: [enemy], data: DATA_SOURCES});
    const rows = picks.flatMap(pick => {
      const prior = priorRows.get(pick.hero.key);
      const target = targetRows.get(pick.hero.key);
      const tierRate = DATA_SOURCES.community.ranks[rank].baseline[pick.hero.key]?.rate;
      if (!prior || !target || !Number.isFinite(tierRate) || !Number.isFinite(pick.score)) return [];
      // Shrink the opponent-specific lift toward the pooled tier performance.
      // Replace one fifth of the existing 40% enemy component with that signal.
      const lift = (prior.rate - tierRate / 100) * prior.count / (prior.count + 400);
      const signal = Math.max(-1, Math.min(1, lift / .12));
      return [{baseline: pick.score, candidate: pick.score + .08 * (signal - pick.matchScore), target}];
    });
    for (const [index, a] of rows.entries()) {
      for (const b of rows.slice(index + 1)) {
        const order = Math.sign(a.target.rate - b.target.rate);
        if (!order) continue;
        minimumCount = Math.min(minimumCount, a.target.count, b.target.count);
        maximumCount = Math.max(maximumCount, a.target.count, b.target.count);
        totals.comparisons++;
        for (const method of ['baseline', 'candidate']) {
          totals[method] += .5 + .5 * order * Math.sign(a[method] - b[method]);
        }
      }
    }
  }
  if (totals.comparisons) groups.push(totals);
}

const sum = (sample, key) => sample.reduce((total, group) => total + group[key], 0);
const agreement = (sample, method) => sum(sample, method) / sum(sample, 'comparisons');
let seed = 123;
const draws = Array.from({length: 4000}, () => {
  const sample = groups.map(() => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return groups[Math.floor(seed / 2 ** 32 * groups.length)];
  });
  return agreement(sample, 'candidate') - agreement(sample, 'baseline');
}).sort((a, b) => a - b);

console.log(JSON.stringify({
  rank, earlier: earlier.generatedAt, later: later.generatedAt,
  scope: 'King’s Row as input; target is pooled all-map community 5v5; rolling windows overlap.',
  comparisons: sum(groups, 'comparisons'), enemyGroups: groups.length,
  reportedPairSamples: [minimumCount, maximumCount],
  baseline: agreement(groups, 'baseline'), candidate: agreement(groups, 'candidate'),
  diagnosticDeltaResampledByEnemy95: [draws[100], draws[3899]],
}, null, 2));
