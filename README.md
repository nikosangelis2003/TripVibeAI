# TripVibe AI

A personalised travel-discovery prototype: a mobile-style interface over a
content-based recommender that ranks places against a user's interest tags and
explains why each result appears.

**Live demo:** _(replace with your GitHub Pages URL — see "Deploying the demo")_

---

## What is real and what is not

This section exists so that no reader of this repository, and no reader of the
accompanying report, can mistake a placeholder for a result. Please keep it
accurate as the project changes.

| Subsystem | Status |
|---|---|
| **Recommender** (ranking, match scores, explanations) | **Implemented and evaluated.** TF-IDF weighted cosine similarity over the tag vocabulary. Method and measurements: [`docs/RECOMMENDER.md`](docs/RECOMMENDER.md) |
| **Evaluation harness** (NDCG, MAP, Precision, baselines) | **Implemented.** Runs offline against hand-annotated relevance judgments: `node eval/run.mjs` |
| Sentiment scores and review summaries | **Placeholder.** Hand-authored strings. No NLP model has been run. Every such field in `src/lib/catalog.js` carries `source: 'placeholder'` |
| Hourly foot-traffic figures | **Placeholder.** Six hardcoded literals. No model has been trained and no historical data has been used |
| Conversational assistant | **Keyword routing over the real recommender.** No language model is called. A sentence is mapped to interest tags; if none match, the For You tags are used |
| Crowdsourced submissions ("Add Gem") | **In-memory only.** There is no backend and no verification pipeline |
| Persistence, authentication, user accounts | **Not implemented** |

The UI labels each placeholder in place, so a visitor to the demo sees the same
disclosure without reading this file.

## Repository layout

```
src/
  lib/
    catalog.js        item catalog + interest taxonomy — single source of truth
    recommender.js    the model: IDF fitting, cosine scoring, explanations,
                      cold-start prior, and the superseded formula kept for comparison
eval/
  qrels.js            graded relevance judgments (4 personas x 5 items) + annotation protocol
  metrics.js          NDCG@k, Precision@k, Average Precision, seeded PRNG
  run.mjs             the harness — compares every scoring rule against baselines
docs/
  RECOMMENDER.md      methodology, results, limitations, next steps
demo/
  index.html          self-contained prototype; no build step, no dependencies
```

`eval/run.mjs` imports `src/lib/recommender.js` directly, so the figures in
`docs/RECOMMENDER.md` describe the model the application actually uses rather
than a reimplementation of it. **Keep the relative paths as they are.**

## Running the evaluation

No dependencies. Node 18 or newer.

```bash
node eval/run.mjs                                 # k=3, relevance>=2, 20000 trials, seed 42
node eval/run.mjs --k 5 --rel 3 --trials 50000    # sensitivity check
```

The harness exits non-zero if the catalog or the judgments fail their integrity
checks, or if the metric implementations fail a self-test on a known ordering.

### Headline results

$k=3$, relevance threshold 2:

| system | NDCG@3 | P@3 | MAP |
|---|---|---|---|
| random | 0.3362 | 0.3743 | 0.4943 |
| popularity (non-personalised control) | 0.4653 | 0.3333 | 0.5003 |
| previous formula | 0.9319 | 0.9167 | 0.8824 |
| Jaccard | 0.9471 | 0.9167 | 0.8796 |
| **TF-IDF cosine** | **0.9471** | **0.9167** | **0.8962** |

Remeasured after the catalog grew to $N=12$ items and 9 tags (`node eval/run.mjs`,
seed 42). TF-IDF cosine is 1.6% above the previous formula on NDCG@3. That gap
is small and not uniform: `night_music` rises from 0.8618 to 1.0000, while
`quiet_cafe` falls from 1.0000 to 0.9226. Forty-eight judgments cannot support
a claim that the new model is more accurate.

What the new model does improve, measurably:

- **Score truthfulness.** Displayed values go from 2 distinct of 12 to 8 of 12. An
  item sharing zero tags with the profile previously displayed `70% Match For You`
  because of a `Math.max(70, ·)` floor; it now displays 0% (items 105, 109, and 111
  on the default profile).
- **Determinism.** Over 4000 permutations of the catalog array — identical data,
  only insertion order changed — the previous ranking varied (sd 0.0382, range
  0.8184–1.0000) because it sorted without a tiebreak and `Array.prototype.sort`
  is stable. The new ranking is invariant (sd 0.0000).
- **Explainability.** The matched-tag set was previously computed and discarded.
  It is now returned and rendered, so the "explainable AI" claim has an
  implementation behind it.

See `docs/RECOMMENDER.md` §6 for limitations. The first is the important one:
48 relevance judgments cannot support a statistical claim, and the catalog must
grow further before the model is worth touching again.

## Running the demo locally

`demo/index.html` is self-contained — open it in a browser, or serve it:

```bash
python3 -m http.server 8000     # then open http://localhost:8000/demo/
```

Loading it over `file://` works too.

Toggle **"Compare with the old formula"** in the *For You* tab to see both scores
side by side on every card, and deselect every interest tag to exercise the
cold-start path. This is the fastest way to demonstrate the problem and the fix
in a presentation.

## Deploying the demo

GitHub Pages, with no build step:

1. Push `demo/index.html` to the default branch.
2. Repository → **Settings** → **Pages**.
3. Under *Build and deployment*, set **Source** to `Deploy from a branch`.
4. Choose your default branch and folder `/ (root)`, then **Save**.
5. Wait for the green check, then open `https://<owner>.github.io/<repo>/demo/`.
6. Put that URL at the top of this file.

Note on images: the demo draws its imagery as CSS gradients rather than loading
photographs. The original prototype hotlinked remote image URLs, which fail
silently under the content-security policy of most static hosts and leave the
interface looking broken. If you want real photographs, commit the image files
to the repository and reference them by relative path — and check each image's
licence before committing it.


In order of value per unit of effort, from `docs/RECOMMENDER.md` §7:

1. **Grow the catalog** to $N \ge 100$ real items. The evaluation can still not
   support a statistical claim at $N = 12$.
2. **Replace placeholder sentiment with one offline pass** of a pretrained
   classifier over a real review corpus, committed as a static JSON file. No
   backend, no API cost, reproducible, defensible under questioning. Verify the
   corpus licence first.
3. **Add a second annotator** to `eval/qrels.js` and report inter-annotator
   agreement.
4. **Add text features** (sentence embeddings over `activitySuggestion` and
   `category`) combined with the tag score. Two judgments in `eval/qrels.js` are
   deliberately constructed so a tag-only model must miss them; this step is the
   answer to them.
5. **Integrate the module into the React application** — the UI still carries the
   superseded scoring and several unwired controls.
6. Collaborative or hybrid methods last. They need interaction data the system
   does not yet collect.