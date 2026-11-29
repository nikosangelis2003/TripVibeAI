#!/usr/bin/env node
/**
 * run.mjs — Offline evaluation of the TripVibe AI recommender.
 *
 *   node eval/run.mjs
 *   node eval/run.mjs --k 3 --rel 2 --trials 20000 --seed 42
 *
 * This harness imports src/lib/recommender.js — the SAME module the React app
 * renders from. The numbers it prints therefore describe the shipped model, not
 * a reimplementation of it.
 *
 * Systems compared:
 *   random        lower bound; expectation over permutations, seeded
 *   popularity    non-personalised control: rank by rating
 *   legacy        the formula this project shipped previously
 *   jaccard       unweighted set overlap, to isolate the contribution of idf
 *   tfidf-raw     cosine with textbook idf = ln(N / n_t)
 *   tfidf-smooth  cosine with idf = ln((1+N)/(1+n_t)) + 1   [production default]
 */

import { CATALOG, validateCatalog } from '../src/lib/catalog.js';
import { PERSONAS, QRELS, validateQrels } from './qrels.js';
import {
  fitIdf, rank, legacyScore, jaccardScore, popularityPrior,
} from '../src/lib/recommender.js';
import {
  ndcgAtK, precisionAtK, averagePrecision, mulberry32, shuffled, mean, stdev,
} from './metrics.js';

/* ----------------------------- args ----------------------------- */
const argv = process.argv.slice(2);
const arg = (name, def) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? def : Number(argv[i + 1]);
};
const K = arg('k', 3);
const REL = arg('rel', 2);
const TRIALS = arg('trials', 20000);
const SEED = arg('seed', 42);

/* --------------------------- integrity -------------------------- */
const problems = [...validateCatalog(), ...validateQrels(CATALOG)];
if (problems.length) {
  console.error('data integrity failures:\n  ' + problems.join('\n  '));
  process.exit(1);
}

/* ------------- metric self-test on a known ordering -------------- */
{
  const q = QRELS.culture_lowcrowd;
  const ideal = Object.keys(q).map(Number).sort((a, b) => q[b] - q[a]);
  const worst = [...ideal].reverse();
  const n1 = ndcgAtK(ideal, q, 5);
  const ap1 = averagePrecision(ideal, q, REL);
  const nw = ndcgAtK(worst, q, 5);
  const ok = Math.abs(n1 - 1) < 1e-12 && Math.abs(ap1 - 1) < 1e-12 && nw < n1;
  console.log(`metric self-test: ideal NDCG@5=${n1.toFixed(4)} AP=${ap1.toFixed(4)} | ` +
              `reversed NDCG@5=${nw.toFixed(4)}  ->  ${ok ? 'PASS' : 'FAIL'}`);
  if (!ok) process.exit(1);
}

/* ---------------------------- systems --------------------------- */
const modelSmooth = fitIdf(CATALOG, { smooth: true });
const modelRaw    = fitIdf(CATALOG, { smooth: false });
const prior       = popularityPrior(CATALOG);
const byScoreDesc = (scored) =>
  scored.sort((a, b) =>
    b.s - a.s ||
    (b.item.rating ?? 0) - (a.item.rating ?? 0) ||
    (a.item.crowdPercent ?? 100) - (b.item.crowdPercent ?? 100) ||
    a.item.id - b.item.id
  ).map((r) => r.item.id);

const systems = {
  popularity: () =>
    [...CATALOG].sort((a, b) => (prior.get(b.id).value) - (prior.get(a.id).value) || a.id - b.id)
               .map((i) => i.id),
  legacy: (p) => byScoreDesc(CATALOG.map((item) => ({ item, s: legacyScore(item, p.interests) ?? 0 }))),
  jaccard: (p) => byScoreDesc(CATALOG.map((item) => ({ item, s: jaccardScore(item, p.interests) }))),
  'tfidf-raw': (p) => rank(CATALOG, p.interests, modelRaw).map((r) => r.item.id),
  'tfidf-smooth': (p) => rank(CATALOG, p.interests, modelSmooth).map((r) => r.item.id),
};

/* ------------------------- random baseline ---------------------- */
function randomBaseline() {
  const rnd = mulberry32(SEED);
  const ids = CATALOG.map((i) => i.id);
  const per = { ndcg: [], p: [], ap: [] };
  for (let t = 0; t < TRIALS; t++) {
    const nd = [], pk = [], ap = [];
    for (const persona of PERSONAS) {
      const order = shuffled(ids, rnd);
      const q = QRELS[persona.id];
      nd.push(ndcgAtK(order, q, K));
      pk.push(precisionAtK(order, q, K, REL));
      ap.push(averagePrecision(order, q, REL));
    }
    per.ndcg.push(mean(nd)); per.p.push(mean(pk)); per.ap.push(mean(ap));
  }
  return {
    ndcg: mean(per.ndcg), p: mean(per.p), map: mean(per.ap),
    sd: { ndcg: stdev(per.ndcg), p: stdev(per.p), map: stdev(per.ap) },
  };
}

/* ----------------------------- run ------------------------------ */
const results = {};
for (const [name, fn] of Object.entries(systems)) {
  const nd = [], pk = [], ap = [];
  for (const persona of PERSONAS) {
    const order = fn(persona);
    const q = QRELS[persona.id];
    nd.push(ndcgAtK(order, q, K));
    pk.push(precisionAtK(order, q, K, REL));
    ap.push(averagePrecision(order, q, REL));
  }
  results[name] = { ndcg: mean(nd), p: mean(pk), map: mean(ap), perPersona: nd };
}
const rnd = randomBaseline();

/* ---------------------------- report ---------------------------- */
const pad = (s, n) => String(s).padEnd(n);
const num = (x, n = 4) => x.toFixed(n).padStart(6);

console.log(`\ncatalog N=${CATALOG.length}  personas=${PERSONAS.length}  judgments=${CATALOG.length * PERSONAS.length}`);
console.log(`metrics: NDCG@${K}, Precision@${K} (relevant = grade >= ${REL}), MAP`);
console.log(`random baseline: ${TRIALS} seeded permutations (seed=${SEED})\n`);

console.log(pad('system', 16) + `NDCG@${K}`.padStart(8) + `P@${K}`.padStart(9) + 'MAP'.padStart(9) + '   lift vs legacy (NDCG)');
console.log('-'.repeat(72));
const base = results.legacy.ndcg;
console.log(pad('random', 16) + num(rnd.ndcg) + '  ' + num(rnd.p) + '  ' + num(rnd.map) +
            `     ${((rnd.ndcg / base - 1) * 100).toFixed(1)}%   (sd ${rnd.sd.ndcg.toFixed(3)})`);
for (const name of ['popularity', 'legacy', 'jaccard', 'tfidf-raw', 'tfidf-smooth']) {
  const r = results[name];
  const lift = name === 'legacy' ? '  —' : `${((r.ndcg / base - 1) * 100 >= 0 ? '+' : '')}${((r.ndcg / base - 1) * 100).toFixed(1)}%`;
  console.log(pad(name, 16) + num(r.ndcg) + '  ' + num(r.p) + '  ' + num(r.map) + '     ' + lift);
}

console.log('\nper-persona NDCG@' + K + ':');
console.log(pad('persona', 24) + ['legacy', 'jaccard', 'tfidf-sm'].map((s) => pad(s, 10)).join(''));
PERSONAS.forEach((p, i) => {
  console.log(pad(p.id, 24) +
    pad(results.legacy.perPersona[i].toFixed(4), 10) +
    pad(results.jaccard.perPersona[i].toFixed(4), 10) +
    pad(results['tfidf-smooth'].perPersona[i].toFixed(4), 10));
});

/* --------------- diagnostic: displayed-score range --------------- */
console.log('\ndisplayed-score diagnostics (default profile in the app):');
const defaultProfile = ['Photography', 'Cozy Cafes', 'Hidden Nightlife', 'Art & Culture'];
const legacyVals = CATALOG.map((i) => legacyScore(i, defaultProfile));
const newVals = rank(CATALOG, defaultProfile, modelSmooth).map((r) => r.displayScore);
const rangeOf = (v) => `${Math.min(...v)}–${Math.max(...v)}  (${new Set(v).size} distinct of ${v.length})`;
console.log('  legacy  : ' + rangeOf(legacyVals));
console.log('  tfidf   : ' + rangeOf(newVals));
const zero = CATALOG.filter((i) => i.tags.every((t) => !defaultProfile.includes(t)));
for (const z of zero) {
  console.log(`  item ${z.id} matches 0 interests -> legacy shows ${legacyScore(z, defaultProfile)}%, tfidf shows ${Math.round(100 * rank(CATALOG, defaultProfile, modelSmooth).find((r) => r.item.id === z.id).score)}%`);
}
console.log();

/* ----------- robustness: is the ranking a function of the DATA, ----------
   ----------- or partly of the order the array happens to be in? ---------
 *
 * The previous implementation sorted with `(a, b) => b.score - a.score` and no
 * tiebreak. Array.prototype.sort is stable, so tied items keep their insertion
 * order — meaning ranking quality depended on the order someone happened to
 * type the catalog in. Adding an item or reformatting the file could silently
 * change what users were shown. This test permutes the catalog array only (the
 * data is identical every time) and reports the spread.
 */
{
  const repoRank = (cat, U) =>
    cat.map((i) => ({ i, s: legacyScore(i, U) ?? 0 })).sort((a, b) => b.s - a.s).map((r) => r.i.id);
  const tfRank = (cat, U) => {
    const m = fitIdf(cat, { smooth: true });
    return rank(cat, U, m).map((r) => r.item.id);
  };

  const rnd2 = mulberry32(SEED + 1);
  const PERMS = 4000;
  const legacySamples = [], tfSamples = [];
  for (let t = 0; t < PERMS; t++) {
    const perm = shuffled(CATALOG, rnd2);
    const l = [], f = [];
    for (const p of PERSONAS) {
      const q = QRELS[p.id];
      l.push(ndcgAtK(repoRank(perm, p.interests), q, K));
      f.push(ndcgAtK(tfRank(perm, p.interests), q, K));
    }
    legacySamples.push(mean(l)); tfSamples.push(mean(f));
  }

  console.log(`order-invariance (${PERMS} permutations of the catalog array, identical data):`);
  const line = (n, xs) => console.log(
    `  ${n.padEnd(14)}mean ${mean(xs).toFixed(4)}  sd ${stdev(xs).toFixed(4)}  ` +
    `range ${Math.min(...xs).toFixed(4)}–${Math.max(...xs).toFixed(4)}`);
  line('legacy', legacySamples);
  line('tfidf', tfSamples);
  console.log(`  verdict: legacy ranking quality depends on array order (sd ${stdev(legacySamples).toFixed(4)}); ` +
              `tfidf + explicit tiebreak is deterministic (sd ${stdev(tfSamples).toFixed(4)}).`);
}

console.log();
