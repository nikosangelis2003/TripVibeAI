/**
 * recommender.js — Content-based recommender over a binary tag space.
 *
 * Pure ES module. No React, no DOM, no side effects. This is deliberate: the
 * evaluation harness in eval/run.mjs imports THIS file, so the numbers reported
 * in the project report are produced by the same code the UI runs. Evaluating a
 * reimplementation of the model is a classic way to report results that the
 * shipped product does not actually achieve.
 *
 * MODEL
 * -----
 * Items and the user profile are vectors over the tag vocabulary, weighted by
 * inverse document frequency, compared by cosine similarity.
 *
 *   idf(t)  = ln((1 + N) / (1 + n_t)) + 1          (smooth, default)
 *   idf(t)  = ln(N / n_t)                          (textbook, smooth: false)
 *
 *   s(U, I) = sum_{t in U∩I} idf(t)^2
 *             / ( sqrt(sum_{t in U} idf(t)^2) * sqrt(sum_{t in I} idf(t)^2) )
 *
 * with s ∈ [0, 1].
 *
 * Why idf and not raw overlap: 'Hidden Nightlife' occurs in 1 of 5 items,
 * 'Art & Culture' in 3. A match on the rare tag is far more informative about
 * this user than a match on the common one. Unweighted overlap throws that away.
 *
 * Why smoothing is the default: the textbook form gives idf(t) = 0 for a tag
 * carried by every item, so an item whose tags are all universal has ||I|| = 0
 * and the cosine is undefined. The smooth form keeps idf(t) >= 1 and is the
 * weighting used by scikit-learn's TfidfVectorizer(smooth_idf=True), so it is
 * citable. It compresses the rarity signal; eval/run.mjs reports both as an
 * ablation so the trade-off is measured rather than asserted.
 *
 * Why cosine: ||U|| is a factor common to every item, so enabling an interest
 * rescales all scores by the same amount and can only reorder items through the
 * dot product — i.e. items that actually carry the newly enabled tag gain
 * relative to those that do not. That is the behaviour the interest toggles in
 * the UI imply. (Absolute displayed percentages still fall when a user enables
 * an interest nothing serves; that is correct — the profile really is less well
 * covered — and it is reported honestly instead of being hidden behind a floor.)
 */

const EPS = 1e-12;

/**
 * Fit the IDF weights on a catalog. Call once per catalog, not per render.
 * @returns {{idf: Map<string,number>, df: Map<string,number>, N: number, smooth: boolean}}
 */
export function fitIdf(catalog, { smooth = true, tagsOf = (i) => i.tags } = {}) {
  const N = catalog.length;
  if (N === 0) return { idf: new Map(), df: new Map(), N: 0, smooth };

  const df = new Map();
  for (const item of catalog) {
    for (const t of new Set(tagsOf(item))) df.set(t, (df.get(t) ?? 0) + 1);
  }

  const idf = new Map();
  for (const [t, n] of df) {
    idf.set(t, smooth ? Math.log((1 + N) / (1 + n)) + 1 : Math.log(N / n));
  }
  return { idf, df, N, smooth };
}

/** L2 norm of the idf-weighted indicator vector for a tag set. */
function norm(tags, idf) {
  let acc = 0;
  for (const t of new Set(tags)) {
    const w = idf.get(t) ?? 0;
    acc += w * w;
  }
  return Math.sqrt(acc);
}

/**
 * Bayesian-shrunk popularity prior, used only for cold start (empty profile).
 *
 *   r̂_I = (n_I * r̄_I + m * μ) / (n_I + m)
 *
 * m is the confidence prior: the number of reviews at which an item's own mean
 * and the global mean are weighted equally. Shrinkage stops an item with 4.9
 * from 3 reviews outranking a 4.7 from 3000.
 *
 * NOTE: this needs `reviewCount`, which the current catalog does not carry
 * (every entry is null). With counts absent the function degenerates to the raw
 * rating, which is a weaker but honest fallback — it is NOT shrinkage, and the
 * report must not claim it is. Populate reviewCount from the real source to
 * activate the prior.
 */
export function popularityPrior(catalog, { m = 50 } = {}) {
  const rated = catalog.filter((i) => typeof i.rating === 'number');
  if (rated.length === 0) return new Map();

  const mu = rated.reduce((a, i) => a + i.rating, 0) / rated.length;
  const haveCounts = rated.every((i) => typeof i.reviewCount === 'number' && i.reviewCount >= 0);

  const out = new Map();
  for (const item of rated) {
    if (!haveCounts) {
      out.set(item.id, { value: item.rating, shrunk: false });
    } else {
      const n = item.reviewCount;
      out.set(item.id, { value: (n * item.rating + m * mu) / (n + m), shrunk: true });
    }
  }
  return out;
}

/**
 * Score one item against a user profile.
 * @returns {{score:number, matched:string[], missing:string[], unmatchedItemTags:string[]}}
 *   matched            — tags driving the score, sorted by idf descending. This is the
 *                        explanation string the UI renders; it is the whole of the
 *                        "explainable AI" claim and it must never be computed and discarded.
 *   missing            — user interests this item does NOT serve (useful for "but note:" copy)
 *   unmatchedItemTags  — what the item offers beyond what the user asked for (discovery hook)
 */
export function scoreItem(item, userInterests, model, { tagsOf = (i) => i.tags } = {}) {
  const { idf } = model;
  const itemTags = [...new Set(tagsOf(item))];
  const profile = [...new Set(userInterests)];
  const profileSet = new Set(profile);
  const itemSet = new Set(itemTags);

  const matched = itemTags.filter((t) => profileSet.has(t));
  const missing = profile.filter((t) => !itemSet.has(t));
  const unmatchedItemTags = itemTags.filter((t) => !profileSet.has(t));

  let dot = 0;
  for (const t of matched) {
    const w = idf.get(t) ?? 0;
    dot += w * w;
  }

  const denom = norm(profile, idf) * norm(itemTags, idf);
  const score = denom < EPS ? 0 : dot / denom;

  matched.sort((a, b) => (idf.get(b) ?? 0) - (idf.get(a) ?? 0));
  return { score, matched, missing, unmatchedItemTags };
}

/**
 * Rank the whole catalog for a profile.
 *
 * `displayScore` is round(100 * score) with NO artificial floor. The previous
 * implementation clamped to [70, 99], which made an item matching zero interests
 * display "70% Match For You". A score floor on a number labelled as a match
 * percentage is not a UI nicety, it is a false statement to the user, and it
 * destroys the ranking: on this catalog it collapsed 5 items into 2 distinct
 * values.
 *
 * Ties are broken by rating, then by lower predicted crowd, then by id, so the
 * order is deterministic — a non-deterministic ranking cannot be evaluated.
 */
export function rank(catalog, userInterests, model, opts = {}) {
  const { coldStartPrior = null } = opts;
  const profile = [...new Set(userInterests ?? [])];

  if (profile.length === 0) {
    const prior = coldStartPrior ?? popularityPrior(catalog);
    return [...catalog]
      .map((item) => ({
        item,
        score: 0,
        displayScore: null,            // null, not a number: there is no match to report yet
        matched: [],
        missing: [],
        unmatchedItemTags: [...new Set(item.tags)],
        coldStart: true,
        priorValue: prior.get(item.id)?.value ?? null,
        priorShrunk: prior.get(item.id)?.shrunk ?? false,
      }))
      .sort((a, b) => (b.priorValue ?? -Infinity) - (a.priorValue ?? -Infinity) || a.item.id - b.item.id);
  }

  return catalog
    .map((item) => {
      const r = scoreItem(item, profile, model, opts);
      return {
        item,
        ...r,
        displayScore: Math.round(100 * r.score),
        coldStart: false,
        priorValue: null,
        priorShrunk: false,
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.item.rating ?? 0) - (a.item.rating ?? 0) ||
        (a.item.crowdPercent ?? 100) - (b.item.crowdPercent ?? 100) ||
        a.item.id - b.item.id
    );
}

/**
 * Human-readable explanation for a ranked row. Returns null when there is
 * nothing honest to say, so the UI renders no badge rather than a vacuous one.
 */
export function explain(row, { maxTags = 3 } = {}) {
  if (row.coldStart) return 'Top rated — toggle your interests to personalise this.';
  if (row.matched.length === 0) return null;
  const shown = row.matched.slice(0, maxTags).join(', ');
  const rest = row.matched.length - Math.min(maxTags, row.matched.length);
  return `Matches your interest in ${shown}${rest > 0 ? ` +${rest} more` : ''}.`;
}

/* ------------------------------------------------------------------ *
 * Baselines. Kept here so the harness scores them through the same
 * interface, and so the regression the new model fixes stays visible.
 * ------------------------------------------------------------------ */

/**
 * The formula this project shipped before, reproduced exactly for comparison:
 *   clamp(60 + 40 * |U∩I| / |U|, 70, 99)
 * Three defects, all measured in eval/run.mjs:
 *   (1) the clamp to [70, 99] truncates the range: an item matching ZERO user
 *       interests still displays 70%. On this catalog 5 items collapse into 2
 *       distinct displayed values.
 *   (2) |U| in the denominator is common to all items, so it does not reorder
 *       them — but it does corrupt the number the UI shows the user: enabling an
 *       interest that nothing serves drops an unrelated item from 80% to 76%
 *       while its relationship to the profile is unchanged.
 *   (3) the decisive defect: with the affine offset and a common denominator the
 *       ranking reduces to sorting by the raw intersection count |U∩I|. There is
 *       no normalisation by |I| (tag-rich items win structurally) and no idf
 *       weighting (a match on a tag 3 of 5 items carry counts exactly as much as
 *       a match on a tag only 1 carries). That is the part that costs accuracy.
 */
export function legacyScore(item, userInterests) {
  const U = [...new Set(userInterests)];
  if (U.length === 0) return null;
  const k = item.tags.filter((t) => U.includes(t)).length;
  return Math.min(99, Math.max(70, Math.round((k / U.length) * 40 + 60)));
}

/** Unweighted Jaccard, to isolate how much of the gain comes from idf alone. */
export function jaccardScore(item, userInterests) {
  const U = new Set(userInterests);
  const I = new Set(item.tags);
  if (U.size === 0 && I.size === 0) return 0;
  let inter = 0;
  for (const t of I) if (U.has(t)) inter++;
  return inter / (U.size + I.size - inter);
}
