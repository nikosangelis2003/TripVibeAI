/**
 * catalog.js — Single source of truth for the item catalog and the interest taxonomy.
 *
 * Why this file exists:
 * The catalog used to live inline inside App.jsx, and the written project report
 * listed a DIFFERENT set of interest tags than the code did. Two sources of truth
 * guarantee drift. Everything (UI, recommender, evaluation harness, report) now
 * reads from here.
 *
 * DATA PROVENANCE — READ BEFORE SUBMITTING
 * ----------------------------------------
 * `sentimentScore`, `sentimentSummary` and `crowdPercent` below are PLACEHOLDER
 * values authored by hand. They are NOT the output of an NLP model or a
 * foot-traffic forecaster. Any field whose value is hand-authored carries
 *   source: 'placeholder'
 * so that the UI can label it honestly and so that no reader of this repo can
 * mistake a literal for a prediction. When a real pipeline replaces a field,
 * change its source marker to 'model' and record the model + dataset in
 * docs/RECOMMENDER.md.
 */

/**
 * UNITS — fixed here so the two front-ends cannot disagree:
 *   sentimentScore  proportion in [0, 1]. Render as Math.round(100 * x) + '%'.
 *   crowdPercent    integer in [0, 100]. Render as-is.
 *   priceTier       index into PRICE_TIERS below.
 * A divergence on exactly this point was found between demo/index.html and this
 * file within hours of both being written, which is why it is now stated.
 */
export const PRICE_TIERS = ['Free Access', '\u20ac', '\u20ac\u20ac', '\u20ac\u20ac\u20ac'];

/** Controlled vocabulary. The UI MUST render from this list, never from literals. */
export const INTEREST_TAXONOMY = [
  { id: 'Photography',      label: '📸 Photography',      color: 'from-pink-500 to-rose-500' },
  { id: 'Cozy Cafes',       label: '☕ Cozy Cafes',        color: 'from-amber-500 to-orange-500' },
  { id: 'Hidden Nightlife', label: '🎷 Hidden Nightlife',  color: 'from-purple-500 to-indigo-500' },
  { id: 'Art & Culture',    label: '🎭 Art & Culture',     color: 'from-cyan-500 to-blue-500' },
  { id: 'Budget Eats',      label: '🌮 Budget Eats',       color: 'from-emerald-500 to-teal-500' },
  { id: 'Nature & Views',   label: '🌿 Nature & Views',    color: 'from-green-500 to-emerald-600' },
  { id: 'Vintage Shopping', label: '🛍️ Vintage Shopping',  color: 'from-fuchsia-500 to-pink-600' },
  { id: 'Music & Concerts', label: '🎵 Music & Concerts',  color: 'from-violet-500 to-purple-600' },
  { id: 'Learning',         label: '📚 Learning',          color: 'from-sky-500 to-indigo-500' },
];

export const TAG_IDS = INTEREST_TAXONOMY.map((t) => t.id);

export const CATALOG = [
  {
    id: 101,
    title: 'Anafiotika Secret Village Alleyways',
    category: 'Nature & Views • Photography',
    tags: ['Photography', 'Nature & Views', 'Art & Culture'],
    rating: 4.9,
    reviewCount: null,          // required for the Bayesian cold-start prior; see recommender.js
    activitySuggestion: 'Golden Hour Sunset Walk & Cycladic Architecture Photography',
    sentimentSummary: 'Peaceful atmosphere away from urban noise.',
    sentimentScore: 0.99,
    crowdPercent: 14,
    estimatedDurationHours: 1.5,
    priceTier: 0,               // 0 = free, 1 = €, 2 = €€, 3 = €€€
    source: { sentiment: 'placeholder', crowd: 'placeholder' },
  },
  {
    id: 102,
    title: 'Underground Vinyl & Speakeasy Bar',
    category: 'Hidden Nightlife • Jazz',
    tags: ['Hidden Nightlife', 'Art & Culture'],
    rating: 4.8,
    reviewCount: null,
    activitySuggestion: 'Late-night Craft Cocktail Tasting accompanied by Retro Vinyl DJ sets',
    sentimentSummary: 'Noted by local musicians for intimate acoustics.',
    sentimentScore: 0.96,
    crowdPercent: 45,
    estimatedDurationHours: 2.5,
    priceTier: 2,
    source: { sentiment: 'placeholder', crowd: 'placeholder' },
  },
  {
    id: 103,
    title: "Roaster's Secret Courtyard Cafe",
    category: 'Cozy Cafes • Specialty Coffee',
    tags: ['Cozy Cafes', 'Budget Eats'],
    rating: 4.9,
    reviewCount: null,
    activitySuggestion: 'Single-Origin Pour Over & Warm Artisanal Pastry Tasting Session',
    sentimentSummary: 'Reviews highlight organic roast aroma and garden seating.',
    sentimentScore: 0.94,
    crowdPercent: 18,
    estimatedDurationHours: 1,
    priceTier: 1,
    source: { sentiment: 'placeholder', crowd: 'placeholder' },
  },
  {
    id: 104,
    title: 'Contemporary Roof Sculpture Garden',
    category: 'Art & Culture • Views',
    tags: ['Art & Culture', 'Photography', 'Nature & Views'],
    rating: 4.7,
    reviewCount: null,
    activitySuggestion: 'Interactive Modern Sculpture Exhibit with 360 Panorama City Views',
    sentimentSummary: 'Visitors note short queues and open-air installations.',
    sentimentScore: 0.97,
    crowdPercent: 25,
    estimatedDurationHours: 2,
    priceTier: 2,
    source: { sentiment: 'placeholder', crowd: 'placeholder' },
  },
  {
    id: 105,
    title: 'Monastiraki Vintage Treasures Bazaar',
    category: 'Vintage Shopping • Street Food',
    tags: ['Vintage Shopping', 'Budget Eats'],
    rating: 4.6,
    reviewCount: null,
    activitySuggestion: 'Retro Camera Hunting & Artisanal Greek Souvlaki Tasting',
    sentimentSummary: 'High sentiment for rare finds and local street food.',
    sentimentScore: 0.93,
    crowdPercent: 55,
    estimatedDurationHours: 2,
    priceTier: 1,
    source: { sentiment: 'placeholder', crowd: 'placeholder' },
  },
  {
    id: 106,
    title: 'Half Note Jazz Cellar',
    category: 'Music & Concerts • Jazz',
    tags: ['Music & Concerts', 'Hidden Nightlife'],
    rating: 4.8,
    reviewCount: null,
    activitySuggestion: 'Late set of live jazz in a small cellar room',
    sentimentSummary: 'Intimate room; musicians say the acoustics stay clear.',
    sentimentScore: 0.95,
    crowdPercent: 40,
    estimatedDurationHours: 2.5,
    priceTier: 2,
    source: { sentiment: 'placeholder', crowd: 'placeholder' },
  },
  {
    id: 107,
    title: 'Plaka History Workshop',
    category: 'Learning • Art & Culture',
    tags: ['Learning', 'Art & Culture'],
    rating: 4.7,
    reviewCount: null,
    activitySuggestion: 'Two-hour guided workshop on Plaka houses, Ottoman through neoclassical',
    sentimentSummary: 'Visitors mention clear teaching and a small group.',
    sentimentScore: 0.92,
    crowdPercent: 22,
    estimatedDurationHours: 2,
    priceTier: 2,
    source: { sentiment: 'placeholder', crowd: 'placeholder' },
  },
  {
    id: 108,
    title: 'Koukaki Reading Room Cafe',
    category: 'Cozy Cafes • Budget',
    tags: ['Cozy Cafes', 'Budget Eats'],
    rating: 4.6,
    reviewCount: null,
    activitySuggestion: 'Slow coffee and a pastry in a quiet reading room',
    sentimentSummary: 'Regulars mention low noise and cheap filter coffee.',
    sentimentScore: 0.93,
    crowdPercent: 12,
    estimatedDurationHours: 1,
    priceTier: 1,
    source: { sentiment: 'placeholder', crowd: 'placeholder' },
  },
  {
    id: 109,
    title: 'Pangrati Souvlaki Counter',
    category: 'Budget Eats • Street Food',
    tags: ['Budget Eats'],
    rating: 4.5,
    reviewCount: null,
    activitySuggestion: 'Quick souvlaki at a standing counter',
    sentimentSummary: 'Praised for price and grilled meat, not for sitting down.',
    sentimentScore: 0.90,
    crowdPercent: 48,
    estimatedDurationHours: 0.5,
    priceTier: 1,
    source: { sentiment: 'placeholder', crowd: 'placeholder' },
  },
  {
    id: 110,
    title: 'Lycabettus Dawn Path',
    category: 'Nature & Views • Photography',
    tags: ['Nature & Views', 'Photography'],
    rating: 4.8,
    reviewCount: null,
    activitySuggestion: 'Dawn walk up the pine path for a city panorama',
    sentimentSummary: 'Early visitors describe an empty path and a clear view.',
    sentimentScore: 0.96,
    crowdPercent: 16,
    estimatedDurationHours: 1.5,
    priceTier: 0,
    source: { sentiment: 'placeholder', crowd: 'placeholder' },
  },
  {
    id: 111,
    title: 'Psyrri Vinyl & Vintage',
    category: 'Vintage Shopping • Music',
    tags: ['Vintage Shopping', 'Music & Concerts'],
    rating: 4.4,
    reviewCount: null,
    activitySuggestion: 'Crate-digging for records with a small listening corner',
    sentimentSummary: 'Shoppers mention rare pressings and a cramped aisle.',
    sentimentScore: 0.88,
    crowdPercent: 35,
    estimatedDurationHours: 1,
    priceTier: 1,
    source: { sentiment: 'placeholder', crowd: 'placeholder' },
  },
  {
    id: 112,
    title: 'Benaki Annex Courtyard',
    category: 'Art & Culture • Photography',
    tags: ['Art & Culture', 'Photography'],
    rating: 4.7,
    reviewCount: null,
    activitySuggestion: 'Small courtyard gallery of modern Greek painting',
    sentimentSummary: 'Notes short queues and room to photograph the courtyard.',
    sentimentScore: 0.94,
    crowdPercent: 20,
    estimatedDurationHours: 1.5,
    priceTier: 1,
    source: { sentiment: 'placeholder', crowd: 'placeholder' },
  },
];

/** Fail loudly if an item carries a tag outside the controlled vocabulary. */
export function validateCatalog(catalog = CATALOG, taxonomy = TAG_IDS) {
  const known = new Set(taxonomy);
  const problems = [];
  for (const item of catalog) {
    for (const t of item.tags) {
      if (!known.has(t)) problems.push(`item ${item.id} ("${item.title}") has unknown tag "${t}"`);
    }
    if (new Set(item.tags).size !== item.tags.length) {
      problems.push(`item ${item.id} has duplicate tags`);
    }
  }
  return problems;
}
