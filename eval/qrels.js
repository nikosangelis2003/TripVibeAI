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
 * LIMITATION, stated plainly: 4 personas x 12 items = 48 judgments. This is far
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
    106: 0, // jazz cellar, €€, a night room rather than a place to shoot
    107: 1, // architecture is discussed, but it is a paid €€ class, not a photo walk
    108: 1, // cheap and very quiet, but a reading room with nothing to photograph
    109: 1, // cheap food, yet a standing counter at 48% crowd is not a calm shoot
    110: 3, // free dawn path, photography and a panorama, 16% crowd
    111: 0, // a record shop; not landscape, not budget food
    112: 2, // courtyard you can photograph, € and 20% crowd, but no landscape
  },
  night_music: {
    102: 3, // speakeasy + vinyl DJ sets + jazz: the persona's core item
    104: 2, // genuine art content, though not an evening venue
    101: 1, // carries Art & Culture, but it is a daytime sunset walk
    103: 0, // 1h daytime cafe
    105: 0, // daytime street-food bazaar
    106: 3, // late live jazz in a small room: the persona's core night out
    107: 1, // culture content, but a daytime class with no music
    108: 0, // daytime cafe
    109: 0, // daytime street food
    110: 0, // a dawn hike, no evening programme and no art
    111: 2, // records and a listening corner, but a shop rather than a late venue
    112: 2, // a real gallery, though it closes before the night out
  },
  quiet_cafe: {
    103: 3, // cozy cafe, €, 18% crowd: exactly the persona
    105: 2, // Budget Eats at €, but a bazaar at 55% contradicts "quiet"
    101: 1, // free and peaceful per its summary, but it is not a cafe
    104: 0, // €€, no food offering
    102: 0, // €€ late-night bar
    106: 0, // a jazz bar, not a place to sit with coffee
    107: 0, // a paid class, no food
    108: 3, // quiet reading-room cafe, €, 12% crowd
    109: 1, // € souvlaki, but you cannot sit and the counter runs at 48%
    110: 1, // free and empty at dawn, but it is a path, not a cafe
    111: 0, // a shop aisle, not a cafe
    112: 0, // a gallery, no food
  },
  culture_lowcrowd: {
    104: 3, // art + nature + views at 25%, summary notes short queues
    101: 3, // nature + art at 14% crowd, described as peaceful
    102: 1, // Art & Culture tag, but 45% crowd and a nightlife context
    103: 0, // quiet, but no culture or nature content
    105: 0, // 55% crowd and no culture content
    106: 1, // a music room can count as culture, but 40% crowd and no views
    107: 2, // a small history class at 22% crowd; culture, not a place to wander
    108: 0, // quiet, but no culture or nature content
    109: 0, // street food at 48%, no culture
    110: 2, // a clear view at 16% crowd, with no museum or art content
    111: 1, // cultural retail in a cramped aisle at 35%
    112: 3, // courtyard gallery, short queues, 20% crowd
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
