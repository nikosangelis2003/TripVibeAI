# TripVibe AI — Recommender: method, evaluation, limitations

This document is the methodology section for the project report. Every number in
it is produced by `node eval/run.mjs`, which imports the same module the React
app renders from (`src/lib/recommender.js`). Re-run it before quoting any figure.

---

## 1. Problem statement

Given a user profile $U$ — a set of interest tags selected in the UI — and a
catalog of items $I_1 \dots I_N$, each annotated with a tag set, produce a
ranking and a per-item match score that the user can interpret.

Both $U$ and each $I$ are represented as binary indicator vectors over a
controlled vocabulary of $|T| = 7$ tags (`src/lib/catalog.js`,
`INTEREST_TAXONOMY`). This is content-based filtering: no collaborative signal
is used, because the system has no interaction history.

## 2. Previous implementation and its defects

The shipped formula was:

$$s_{\text{legacy}}(U,I)=\operatorname{clamp}_{70}^{99}\!\left(60+40\cdot\frac{|U\cap I|}{|U|}\right)$$

followed by `sort((a,b) => b.score - a.score)` with no tiebreak.

**Defect 1 — the clamp makes the displayed number false.** The minimum of the
unclamped expression is 60, so `Math.max(70, ·)` guarantees every item displays
at least 70%. Measured on the catalog with the app's default profile
`[Photography, Cozy Cafes, Hidden Nightlife, Art & Culture]`:

| | displayed range | distinct values (of 5) |
|---|---|---|
| legacy | 70–80 | **2** |
| this work | 0–68 | **4** |

Item 105 (*Monastiraki Vintage Treasures Bazaar*) shares **zero** tags with that
profile and was displayed to the user as **70% Match For You**. That is not a
calibration issue; it is a false statement rendered in the product UI next to
the words "Match For You".

**Defect 2 — $|U|$ in the denominator distorts the displayed score.** $|U|$ is
common to all items, so it does not reorder them, but it does change what the
user reads: enabling an interest that an item does not serve drops that item
from 80% to 76% although its relationship to the profile has not changed. The
interest toggles are an expression of preference; the number should not move for
items they do not concern.

**Defect 3 — the ranking is the raw intersection count.** With a common
denominator and an affine offset, $s_{\text{legacy}}$ is a monotone function of
$|U \cap I|$. There is therefore no normalisation by $|I|$ (tag-rich items are
structurally favoured) and no frequency weighting (a match on `Art & Culture`,
carried by 3 of 5 items, counts exactly as much as a match on
`Hidden Nightlife`, carried by 1).

**Defect 4 — the ranking is not a function of the data alone.** With no tiebreak
and a stable sort, tied items retain catalog insertion order. See §5.

## 3. Method

Fit inverse document frequency on the catalog, then rank by cosine similarity in
the idf-weighted tag space:

$$idf(t)=\ln\!\frac{1+N}{1+n_t}+1
\qquad
s(U,I)=\frac{\sum_{t\in U\cap I} idf(t)^2}{\sqrt{\sum_{t\in U} idf(t)^2}\;\sqrt{\sum_{t\in I} idf(t)^2}}\in[0,1]$$

where $n_t$ is the number of items carrying tag $t$.

The smoothed idf is the weighting used by scikit-learn's
`TfidfVectorizer(smooth_idf=True)`. It is preferred over the textbook
$\ln(N/n_t)$ because the latter yields $idf(t)=0$ for a tag carried by every
item, making $\lVert I \rVert = 0$ and the cosine undefined; the smoothed form
keeps $idf(t)\ge 1$. Both are evaluated in §5 (`tfidf-raw`, `tfidf-smooth`).

Fitted weights on the current catalog ($N=5$):

| tag | $n_t$ | $idf(t)$ |
|---|---|---|
| Hidden Nightlife | 1 | 2.0986 |
| Cozy Cafes | 1 | 2.0986 |
| Vintage Shopping | 1 | 2.0986 |
| Photography | 2 | 1.6931 |
| Nature & Views | 2 | 1.6931 |
| Budget Eats | 2 | 1.6931 |
| Art & Culture | 3 | 1.4055 |

The displayed score is $\operatorname{round}(100\,s)$ with **no floor**. Ties are
broken explicitly by rating, then lower predicted crowd, then id, so the output
is a deterministic function of the data.

**Cold start.** With $U=\emptyset$ no match exists, so the UI shows no
percentage (`displayScore: null`) and the catalog is ordered by a popularity
prior with Bayesian shrinkage:

$$\hat r_I=\frac{n_I\bar r_I+m\mu}{n_I+m}$$

$\mu$ is the catalog mean rating and $m$ the number of reviews at which an item's
own mean and the global mean carry equal weight. **This is currently inactive:**
every `reviewCount` in `catalog.js` is `null`, so the function falls back to the
raw rating. That fallback is *not* shrinkage and the report must not describe it
as such. Populating `reviewCount` from the real data source activates it.

## 4. Evaluation protocol

$4$ personas $\times\ 5$ items $=20$ graded relevance judgments
(`eval/qrels.js`), on the TREC scale $0$–$3$.

**The labels are independent of the model's input.** They were assigned by
reading each item's `activitySuggestion`, `priceTier`, `crowdPercent`,
`estimatedDurationHours` and `category`. The model receives only `tags`. Had the
labels been derived from tag overlap, the evaluation would score the model
against its own input and every metric below would be vacuous.

Metrics, with $rel_i$ the grade at rank $i$:

$$DCG@k=\sum_{i=1}^{k}\frac{2^{rel_i}-1}{\log_2(i+1)},\qquad
NDCG@k=\frac{DCG@k}{IDCG@k}$$

$$P@k=\frac{|\{i\le k: rel_i\ge 2\}|}{k},\qquad
AP=\frac{1}{|R|}\sum_{i:\,rel_i\ge 2}P@i,\qquad MAP=\operatorname{mean}_u AP_u$$

`eval/run.mjs` asserts $NDCG@5 = AP = 1$ on the ideal ordering before reporting
anything, so a broken metric cannot silently produce plausible numbers.

Systems compared: `random` (20 000 seeded permutations), `popularity`
(non-personalised control), `legacy`, `jaccard` (unweighted overlap, to isolate
the contribution of idf), `tfidf-raw`, `tfidf-smooth`.

## 5. Results

$k=3$, relevance threshold $2$, seed $42$:

| system | NDCG@3 | P@3 | MAP |
|---|---|---|---|
| random | 0.5266 | 0.4494 | 0.6267 |
| popularity | 0.6048 | 0.3333 | 0.5792 |
| legacy | 0.9690 | 0.6667 | 0.9375 |
| jaccard | 0.9690 | 0.6667 | 0.9375 |
| tfidf-raw | 0.9690 | 0.6667 | 0.9375 |
| **tfidf-smooth** | **0.9690** | **0.6667** | **0.9375** |

### 5.1 Negative result, reported as such

**The idf weighting produces no ranking improvement on this catalog.** All four
scoring rules return *identical permutations* for all four personas, at every
$k$ from 1 to 5. The gain over `random` (+84%) and `popularity` (+60%) shows the
evaluation has discriminative power, so the tie between the scoring rules is a
real finding and not a broken harness.

The explanation is catalog size. With $N=5$ and a 7-tag vocabulary the items are
almost disjoint in tag space, so the intersection count and the idf-weighted
cosine agree on order. The weighting can only matter when items share tags and
tag frequencies genuinely vary. **Any claim that this model ranks more
accurately than the previous one is unsupported by this experiment and must not
appear in the report.**

### 5.2 What the method does measurably improve

**(a) Score truthfulness** — §2, Defect 1. Displayed values go from 2 distinct
of 5 to 4 of 5, and the zero-match item from a false 70% to a correct 0%.

**(b) Determinism** — 4 000 permutations of the catalog *array* (data identical,
only insertion order changed):

| system | mean NDCG@3 | sd | range |
|---|---|---|---|
| legacy | 0.9582 | **0.0226** | 0.9271 – 0.9930 |
| tfidf | 0.9690 | **0.0000** | 0.9690 – 0.9690 |

The previous ranking quality was partly a function of the order the catalog
happened to be typed in. Appending an item or reformatting the file could change
what users were shown, with no code change and nothing in the diff to indicate
it. The explicit tiebreak removes this.

**(c) Explainability** — the previous code computed the matched-tag set and
discarded it, so the "Explainable AI" claim in the report had no implementation.
`scoreItem` now returns `matched`, `missing` and `unmatchedItemTags`, and
`explain()` renders a sentence naming the tags that drove the score.

## 6. Limitations

1. **$N=5$, 20 judgments.** Too small for any statistical claim. No confidence
   intervals are reported because none would be meaningful. The first priority
   is catalog size, not model sophistication.
2. **Single annotator, no inter-annotator agreement.** A second annotator and a
   Cohen's $\kappa$ would be cheap and would materially strengthen §4.
3. **Personas are constructed, not sampled.** They are not evidence about real
   users. A short questionnaire with real respondents would replace them.
4. **Tag vocabulary cannot express free-text signal.** Two labels are
   deliberately adversarial: item 105's activity is "Retro **Camera** Hunting",
   which serves a photography interest the tags do not encode, and the same item
   is a poor fit for the quiet-cafe persona at 55% predicted crowd despite
   matching `Budget Eats`. A tag-only model cannot capture either. This is the
   motivation for §7, not noise to tune away.
5. **Sentiment and crowd figures are placeholders.** Every such field in
   `catalog.js` carries `source: 'placeholder'`. No NLP model and no forecaster
   has been run. The report must describe them as simulated until that changes.

## 7. Next steps, in order of value per unit of effort

1. **Grow the catalog.** Nothing in §5 can be improved while $N=5$. Target
   $N\ge 100$ with real items before touching the model again.
2. **Replace placeholder sentiment with one offline pass.** Run a pretrained
   sentiment classifier over a real public review corpus once, locally, and
   commit the resulting JSON. No backend, no API cost, reproducible, and the
   numbers become defensible under questioning. Verify the corpus licence first.
3. **Add a second annotator** and report agreement.
4. **Text features.** Represent `activitySuggestion` and `category` with
   sentence embeddings and combine with the tag score, $s = \alpha s_{\text{tag}}
   + (1-\alpha)s_{\text{text}}$, tuning $\alpha$ on held-out judgments. This is
   the direct answer to limitation 4.
5. **Only then** consider collaborative or hybrid methods, which need
   interaction data the system does not yet collect.

---

## Reproducing

```bash
node eval/run.mjs                                  # defaults: k=3, rel=2, trials=20000, seed=42
node eval/run.mjs --k 5 --rel 3 --trials 50000     # sensitivity check
```

No dependencies. The harness exits non-zero if the catalog or the judgments fail
integrity checks, or if the metric self-test fails.
