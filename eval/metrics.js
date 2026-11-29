/**
 * metrics.js — Ranking metrics. Pure functions over (ranked ids, qrels).
 *
 * All three are standard; the formulas are reproduced so the report can cite
 * exactly what was computed rather than "we used NDCG".
 */

/**
 * Discounted Cumulative Gain with exponential gain:
 *   DCG@k = sum_{i=1..k} (2^rel_i - 1) / log2(i + 1)
 * The exponential form is used (rather than linear gain) because it rewards
 * putting a grade-3 item first much more than a grade-1 item, which matches how
 * a user experiences a recommendation list.
 */
export function dcgAtK(rankedIds, qrels, k) {
  let acc = 0;
  const n = Math.min(k, rankedIds.length);
  for (let i = 0; i < n; i++) {
    const rel = qrels[rankedIds[i]] ?? 0;
    acc += (Math.pow(2, rel) - 1) / Math.log2(i + 2);
  }
  return acc;
}

/** IDCG@k: DCG of the ideal ordering (all judged items sorted by grade desc). */
export function idcgAtK(qrels, k) {
  const grades = Object.values(qrels).sort((a, b) => b - a);
  let acc = 0;
  const n = Math.min(k, grades.length);
  for (let i = 0; i < n; i++) acc += (Math.pow(2, grades[i]) - 1) / Math.log2(i + 2);
  return acc;
}

/** NDCG@k = DCG@k / IDCG@k, in [0,1]. Returns 1 when no item is relevant. */
export function ndcgAtK(rankedIds, qrels, k) {
  const idcg = idcgAtK(qrels, k);
  return idcg === 0 ? 1 : dcgAtK(rankedIds, qrels, k) / idcg;
}

/** Precision@k against a binary cut of the graded labels. */
export function precisionAtK(rankedIds, qrels, k, relThreshold = 2) {
  const n = Math.min(k, rankedIds.length);
  if (n === 0) return 0;
  let hits = 0;
  for (let i = 0; i < n; i++) if ((qrels[rankedIds[i]] ?? 0) >= relThreshold) hits++;
  return hits / n;
}

/**
 * Average Precision over the full ranking:
 *   AP = (1/|R|) * sum over relevant positions k of P@k
 * MAP is the mean of AP across personas.
 */
export function averagePrecision(rankedIds, qrels, relThreshold = 2) {
  const relevantTotal = Object.values(qrels).filter((g) => g >= relThreshold).length;
  if (relevantTotal === 0) return 1;
  let hits = 0, acc = 0;
  for (let i = 0; i < rankedIds.length; i++) {
    if ((qrels[rankedIds[i]] ?? 0) >= relThreshold) {
      hits++;
      acc += hits / (i + 1);
    }
  }
  return acc / relevantTotal;
}

/** Mulberry32: tiny seeded PRNG so the random baseline is reproducible. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(arr, rnd) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function mean(xs) {
  return xs.length === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length;
}

export function stdev(xs) {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
}
