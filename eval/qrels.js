/**
 * qrels.js — Graded relevance judgments ("query relevance sets", TREC convention).
 *
 * ANNOTATION PROTOCOL — this paragraph belongs verbatim in the project report.
 * ---------------------------------------------------------------------------
 * Each (persona, item) pair carries a graded relevance label:
 *
 *   3 = highly relevant   — a core recommendation for this persona
 *   2 = relevant          — a reasonable recommendation
 *   1 = marginal          — defensible but not what the persona came for
 *   0 = not relevant
 *
 * The labels were assigned by a human reading each item's FULL record:
 * `activitySuggestion`, `priceTier`, `crowdPercent`, `estimatedDurationHours`
 * and `category` — i.e. fields the model does not receive. The model sees only
 * `tags`. This separation is the point of the exercise: if the labels were
 * derived from tag overlap, the evaluation would be scoring the model against
 * its own input and every metric would be meaningless by construction.
 *
 * Two labels are deliberately "hard" cases where free text carries signal the
 * tag vocabulary cannot express, and the model is expected to miss them:
 *   - (budget_photographer, 105): the activity is "Retro CAMERA Hunting", which
 *     serves a photography interest, but item 105 carries no Photography tag.
 *   - (quiet_cafe, 105): a bazaar at 55% predicted crowd is a poor fit for a
 *     persona defined by wanting quiet, despite matching Budget Eats.
 * These are the motivation for the text-embedding extension in docs/RECOMMENDER.md,
 * not noise to be tuned away.
 *
 * LIMITATION, stated plainly: 4 personas x 5 items = 20 judgments. This is far
 * too small to support a statistical claim. What the harness establishes is
 * (a) that the apparatus is correct and reproducible, and (b) the direction and
 * rough magnitude of the difference between the scoring rules. Any sentence in
 * the report of the form "method X is significantly better" is unsupported at
 * this N and must not be written. Scale the catalog first.
 */

export const PERSONAS = [
  {
    id: 'budget_photographer',
    label: 'Budget photographer, avoids crowds',
    interests: ['Photography', 'Nature & Views', 'Budget Eats'],
    rationale:
      'Shoots architecture and landscape, spends little, deliberately avoids peak hours.',
  },
  {
    id: 'night_music',
    label: 'Night owl, music and art',
    interests: ['Hidden Nightlife', 'Art & Culture'],
    rationale: 'Goes out late, cares about atmosphere and live/recorded music over food.',
  },
  {
    id: 'quiet_cafe',
    label: 'Quiet cafes and cheap food',
    interests: ['Cozy Cafes', 'Budget Eats'],
    rationale: 'Wants to sit down somewhere calm and inexpensive; crowding is a dealbreaker.',
  },
  {
    id: 'culture_lowcrowd',
    label: 'Culture seeker avoiding congestion',
    interests: ['Art & Culture', 'Nature & Views'],
    rationale: 'Museums, art and views, but will skip anything with a queue.',
  },
];

/** QRELS[personaId][itemId] = graded relevance 0..3 */
export const QRELS = {
  budget_photographer: {
    101: 3, // photography + nature, free entry, 14% crowd, golden-hour activity: textbook fit
    104: 2, // photography + nature + panorama, but priceTier 2 works against "budget"
    105: 2, // "Retro Camera Hunting" + Budget Eats at €; 55% crowd is the only drawback
    103: 1, // cheap and very quiet, but nothing visual to shoot
    102: 0, // nightlife, €€, serves none of the three interests
  },
  night_music: {
    102: 3, // speakeasy + vinyl DJ sets + jazz: the persona's core item
    104: 2, // genuine art content, though not an evening venue
    101: 1, // carries Art & Culture, but it is a daytime sunset walk
    103: 0, // 1h daytime cafe
    105: 0, // daytime street-food bazaar
  },
  quiet_cafe: {
    103: 3, // cozy cafe, €, 18% crowd: exactly the persona
    105: 2, // Budget Eats at €, but a bazaar at 55% contradicts "quiet"
    101: 1, // free and peaceful per its summary, but it is not a cafe
    104: 0, // €€, no food offering
    102: 0, // €€ late-night bar
  },
  culture_lowcrowd: {
    104: 3, // art + nature + views at 25%, summary notes short queues
    101: 3, // nature + art at 14% crowd, described as peaceful
    102: 1, // Art & Culture tag, but 45% crowd and a nightlife context
    103: 0, // quiet, but no culture or nature content
    105: 0, // 55% crowd and no culture content
  },
};

export function qrelsFor(personaId) {
  const q = QRELS[personaId];
  if (!q) throw new Error(`no qrels for persona "${personaId}"`);
  return q;
}

/** Sanity: every persona must be judged against every catalog item. */
export function validateQrels(catalog) {
  const problems = [];
  const ids = catalog.map((i) => i.id);
  for (const p of PERSONAS) {
    const q = QRELS[p.id];
    if (!q) { problems.push(`persona ${p.id}: no qrels`); continue; }
    for (const id of ids) {
      if (!(id in q)) problems.push(`persona ${p.id}: item ${id} unjudged`);
    }
    for (const k of Object.keys(q)) {
      if (!ids.includes(Number(k))) problems.push(`persona ${p.id}: judged unknown item ${k}`);
      const v = q[k];
      if (!Number.isInteger(v) || v < 0 || v > 3) problems.push(`persona ${p.id}: item ${k} grade ${v} out of range`);
    }
  }
  return problems;
}
