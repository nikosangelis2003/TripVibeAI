/**
 * chatMatch.js — Map a chat sentence onto interest-tag ids.
 *
 * This is a keyword table, not a language model. The chat UI ranks the catalog
 * with whatever this returns. An empty result means the caller should keep the
 * tags the user already toggled in For You.
 */

const RULES = [
  [/cafe|coffee|quiet/, ['Cozy Cafes']],
  [/budget|cheap|low budget|φθην/, ['Budget Eats']],
  [/food|souvlaki|φαγητ|\beat\b/, ['Budget Eats']],
  [/histor|culture|museum|μουσε|ιστορ/, ['Art & Culture']],
  [/music|jazz|concert|vinyl|συναυλ|\blive\b/, ['Music & Concerts']],
  [/\bbar\b|nightlife|club/, ['Hidden Nightlife']],
  [/photo|nature|sunset|\bview\b/, ['Photography', 'Nature & Views']],
  [/vintage|bazaar|\bshop\b/, ['Vintage Shopping']],
  [/learn|workshop|educat|εκπαιδ/, ['Learning']],
];

export function tagsFromQuery(text) {
  const q = String(text || '').toLowerCase();
  const tags = [];
  for (const [re, ids] of RULES) {
    if (re.test(q)) {
      for (const id of ids) if (!tags.includes(id)) tags.push(id);
    }
  }
  return tags;
}
