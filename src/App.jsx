/**
 * App.jsx — TripVibe AI
 *
 * WHAT CHANGED FROM THE PREVIOUS VERSION, and why. Read this before editing.
 *
 * 1. The catalog and the interest taxonomy are gone from this file. They live in
 *    src/lib/catalog.js, which is the single source of truth shared with the
 *    evaluation harness and the written report. Two copies drift: the project
 *    already shipped a report listing different interest tags than the code.
 *
 * 2. The scoring formula is gone from this file. It lives in
 *    src/lib/recommender.js and is the model measured in docs/RECOMMENDER.md.
 *    The old formula clamped every score to [70, 99], so an item sharing zero
 *    tags with the user's profile displayed "70% Match For You". It also sorted
 *    with no tiebreak, which made ranking quality depend on the order the
 *    catalog array happened to be typed in.
 *
 * 3. The itinerary is state, not a const. "Add to Itinerary" previously showed a
 *    toast and navigated to a tab without adding anything.
 *
 * 4. Every placeholder figure is labelled as such in the UI. Sentiment scores
 *    and crowd percentages are hand-authored; no model produces them.
 *
 * 5. Images are gradients, not remote URLs. The previous hotlinked photographs
 *    fail silently under the content-security policy of GitHub Pages and most
 *    static hosts, leaving the interface looking broken.
 *
 * ORGANISATION: each tab is a separate component below its own banner comment.
 * Two people can edit different tabs without touching the same lines. Splitting
 * them into separate files under src/components/ is the next refactor.
 */

import React, { useState, useMemo, useCallback } from 'react';
import {
  Sparkles, Compass, TrendingUp, PlusCircle, User, Star, Users, Clock, Filter,
  Camera, Send, MessageSquare, Bell, MapPin, Globe, CheckCircle2, Zap, Bookmark,
  Sliders, Flame, Info, Trash2, Mountain, Music, Coffee, Palette, ShoppingBag,
  BookOpen,
} from 'lucide-react';

import { CATALOG, INTEREST_TAXONOMY, PRICE_TIERS } from './lib/catalog';
import { fitIdf, rank, explain, legacyScore } from './lib/recommender';
import { tagsFromQuery } from './lib/chatMatch';

/* ================================================================== *
 * Presentation helpers
 * ================================================================== */

/** Gradient + glyph stand-ins for photographs. Keyed by tag, first match wins. */
const VISUAL = {
  'Nature & Views':   { grad: 'from-emerald-700 via-teal-800 to-slate-900',   Icon: Mountain },
  'Hidden Nightlife': { grad: 'from-purple-800 via-indigo-900 to-slate-900',  Icon: Music },
  'Cozy Cafes':       { grad: 'from-amber-700 via-orange-900 to-slate-900',   Icon: Coffee },
  'Art & Culture':    { grad: 'from-cyan-700 via-blue-900 to-slate-900',      Icon: Palette },
  'Vintage Shopping': { grad: 'from-fuchsia-800 via-pink-900 to-slate-900',   Icon: ShoppingBag },
  'Photography':      { grad: 'from-rose-800 via-pink-900 to-slate-900',      Icon: Camera },
  'Budget Eats':      { grad: 'from-lime-800 via-emerald-900 to-slate-900',   Icon: Coffee },
  'Music & Concerts': { grad: 'from-violet-800 via-purple-900 to-slate-900',  Icon: Music },
  'Learning':         { grad: 'from-sky-800 via-indigo-900 to-slate-900',     Icon: BookOpen },
};
const visualFor = (item) =>
  VISUAL[(item.tags || []).find((t) => VISUAL[t])] ?? { grad: 'from-slate-700 to-slate-900', Icon: MapPin };

/** sentimentScore is a proportion in [0,1] — see the UNITS block in catalog.js. */
const pct = (proportion) => Math.round(100 * proportion);

function Thumb({ item, className = 'h-40' }) {
  const { grad, Icon } = visualFor(item);
  return (
    <div className={`relative ${className} w-full bg-gradient-to-br ${grad} flex items-center justify-center overflow-hidden`}>
      <Icon className="w-20 h-20 text-white/15" aria-hidden="true" />
    </div>
  );
}

/** Inline disclosure that a figure is not model output. Keep these. */
function Provenance({ children }) {
  return (
    <div className="flex items-start gap-1.5 text-[9px] text-amber-300/80 bg-amber-950/30 border border-amber-500/25 rounded-lg px-2 py-1 font-semibold leading-snug">
      <Info className="w-3 h-3 shrink-0 mt-px" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

/** Maps an item onto the shape the itinerary cards render. */
const vibeOf = (item) =>
  item.tags.includes('Hidden Nightlife') || item.tags.includes('Music & Concerts') ? 'nightlife'
  : item.tags.includes('Cozy Cafes') || item.tags.includes('Budget Eats') ? 'food'
  : item.tags.includes('Art & Culture') || item.tags.includes('Learning') ? 'culture'
  : 'nature';

const toStop = (item, time, addedByUser = false) => ({
  id: item.id, title: item.title, category: item.category, tags: item.tags,
  time: time || 'Flexible', sentimentScore: item.sentimentScore,
  reviewHighlights: item.sentimentSummary, predictedCrowd: item.crowdPercent,
  vibe: vibeOf(item), addedByUser,
});

const byId = (id) => CATALOG.find((i) => i.id === id);

/* ================================================================== *
 * TAB — AI chat (scripted simulation; no model is called)
 * ================================================================== */

function ChatTab({ messages, generating, input, setInput, onSend, onGo }) {
  const prompts = [
    'Athens: neon bars & live jazz gems',
    'Quiet cafes, low budget',
    'Culture without the queues',
  ];

  return (
    <div className="flex flex-col h-full justify-between gap-4">
      <div className="space-y-3">
        <div className="bg-gradient-to-r from-indigo-900/60 via-fuchsia-950/40 to-slate-900/80 border border-fuchsia-500/30 p-4 rounded-3xl space-y-2 shadow-xl">
          <div className="flex items-center gap-1.5 text-cyan-300 font-bold text-xs uppercase tracking-wider">
            <Zap className="w-4 h-4 text-fuchsia-400" aria-hidden="true" /> Conversational Trip Architect
          </div>
          <p className="text-slate-200 text-[11px] leading-relaxed font-medium">
            Describe a destination or mood. The interest toggles in &ldquo;For You&rdquo; drive the real scoring model.
          </p>
          <Provenance>
            This chat is a <b>scripted simulation</b>. No language model is called. The recommender in
            &ldquo;For You&rdquo; is real code.
          </Provenance>
        </div>

        <div className="space-y-3 pt-1">
          {messages.map((m) => (
            <div key={m.id} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
              <div className={`max-w-[88%] p-4 rounded-3xl text-xs leading-relaxed font-medium ${
                m.sender === 'user'
                  ? 'bg-gradient-to-r from-fuchsia-600 via-pink-600 to-indigo-600 text-white rounded-br-none shadow-lg'
                  : 'bg-slate-900/90 text-slate-100 border border-indigo-500/30 rounded-bl-none shadow-xl'}`}>
                {m.text}
                {m.hasAction && (
                  <div className="grid grid-cols-2 gap-2 mt-3 pt-2 border-t border-white/20">
                    <button onClick={() => onGo('recommendations')}
                      className="bg-white/20 hover:bg-white/30 text-white py-2 rounded-xl font-bold flex items-center justify-center gap-1 text-[10px] transition">
                      <Flame className="w-3.5 h-3.5 text-pink-300" aria-hidden="true" /> View For You
                    </button>
                    <button onClick={() => onGo('itinerary')}
                      className="bg-gradient-to-r from-cyan-400 to-fuchsia-500 text-slate-950 font-black py-2 rounded-xl flex items-center justify-center gap-1 text-[10px] shadow-md transition">
                      <Compass className="w-3.5 h-3.5" aria-hidden="true" /> Itineraries
                    </button>
                  </div>
                )}
              </div>
              <span className="text-[9px] text-slate-400 font-medium mt-1 px-2">{m.timestamp}</span>
            </div>
          ))}

          {generating && (
            <div role="status" className="flex items-center gap-2.5 text-xs text-cyan-300 bg-indigo-950/70 p-3.5 rounded-3xl w-fit border border-cyan-400/40 shadow-lg">
              <Sparkles className="w-4 h-4 animate-spin text-fuchsia-400" aria-hidden="true" />
              <span className="font-semibold">Re-ranking catalog…</span>
            </div>
          )}
        </div>
      </div>

      <div className="pt-2 space-y-2.5">
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {prompts.map((p) => (
            <button key={p} onClick={() => onSend(p)}
              className="text-[10px] font-semibold whitespace-nowrap bg-slate-900/90 hover:bg-slate-800 text-cyan-200 border border-cyan-500/30 px-3 py-1.5 rounded-full transition shadow-md">
              ✨ {p}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 bg-slate-900/95 border border-fuchsia-500/40 rounded-3xl p-2 pl-4 shadow-xl focus-within:border-cyan-400 transition">
          <label htmlFor="chat-input" className="sr-only">Describe your trip</label>
          <input id="chat-input" type="text" value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSend()}
            placeholder="Describe your trip vibe or interests…"
            className="w-full bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none font-medium" />
          <button onClick={() => onSend()} aria-label="Send message"
            className="bg-gradient-to-r from-fuchsia-500 to-indigo-600 p-2.5 rounded-2xl text-white shadow-lg shadow-fuchsia-500/40 hover:scale-105 transition">
            <Send className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== *
 * TAB — For You. The recommender surface.
 * ================================================================== */

function RecommendationsTab({ interests, toggleInterest, showLegacy, setShowLegacy, saved, toggleSave, onAdd }) {
  // fitIdf depends only on the catalog, so it is fitted once, not per render.
  const model = useMemo(() => fitIdf(CATALOG), []);
  const rows = useMemo(() => rank(CATALOG, interests, model), [interests, model]);

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-indigo-950/80 via-fuchsia-950/60 to-slate-900 border border-fuchsia-500/30 p-4 rounded-3xl space-y-3 shadow-xl">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-fuchsia-400" aria-hidden="true" />
            <h2 className="text-sm font-black text-white">AI Recommender Hub</h2>
          </div>
          <span className="text-[10px] bg-fuchsia-500/20 text-fuchsia-300 font-extrabold px-2.5 py-0.5 rounded-full border border-fuchsia-500/30">
            TF-IDF cosine
          </span>
        </div>
        <p className="text-xs text-slate-300 font-medium leading-relaxed">
          Toggle interests — every score and explanation below is recomputed from the tag vectors.
        </p>
        <p className="text-[11px] text-cyan-200/90 font-medium leading-snug">
          Ranked from your interest tags. AI Chat can also pick tags from what you type.
        </p>

        <div className="space-y-1.5 pt-1">
          <span className="text-[10px] font-extrabold text-cyan-300 uppercase tracking-wider block">
            Your interest tags
          </span>
          <div className="flex flex-wrap gap-1.5">
            {INTEREST_TAXONOMY.map((interest) => {
              const active = interests.includes(interest.id);
              return (
                <button key={interest.id} onClick={() => toggleInterest(interest.id)} aria-pressed={active}
                  className={`text-[10px] font-bold px-3 py-1.5 rounded-full border transition flex items-center gap-1 ${
                    active
                      ? `bg-gradient-to-r ${interest.color} text-white border-transparent shadow-md scale-105`
                      : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:text-slate-200'}`}>
                  {interest.label}
                  {active && <CheckCircle2 className="w-3 h-3 text-white ml-0.5" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Presentation aid for the project defence: both scores, side by side. */}
        <div className="pt-2 border-t border-slate-700/60 space-y-1.5">
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="text-[10px] font-bold text-rose-300">Compare with the old formula</span>
            <input type="checkbox" checked={showLegacy} onChange={(e) => setShowLegacy(e.target.checked)} className="sr-only peer" />
            <span className="w-9 h-5 rounded-full bg-slate-800 peer-checked:bg-gradient-to-r peer-checked:from-rose-500 peer-checked:to-pink-600 transition flex items-center p-0.5 peer-checked:justify-end">
              <span className="w-4 h-4 rounded-full bg-white shadow" />
            </span>
          </label>
          {showLegacy && (
            <p className="text-[10px] text-rose-200/90 bg-rose-950/40 border border-rose-500/25 rounded-xl px-2.5 py-1.5 font-medium leading-snug">
              The old formula clamped every score into 70–99, so an item matching <b>zero</b> interests still
              read 70%. Deselect every tag to see the cold-start path.
            </p>
          )}
        </div>
      </div>

      <div className="flex justify-between items-center px-1">
        <span className="text-[11px] font-extrabold text-slate-300 uppercase tracking-widest flex items-center gap-1.5">
          <Flame className="w-4 h-4 text-pink-400" aria-hidden="true" /> Ranked ({rows.length})
        </span>
        <span className="text-[10px] text-cyan-300 font-bold">
          {interests.length ? 'Sorted by match' : 'Cold start: by rating'}
        </span>
      </div>

      <div className="space-y-3.5">
        {rows.map((row) => {
          const item = row.item;
          const reason = explain(row);
          const old = legacyScore(item, interests);
          const isSaved = saved.includes(item.id);

          return (
            <div key={item.id} className="bg-slate-900/90 rounded-3xl overflow-hidden border border-fuchsia-500/25 shadow-xl transition-all hover:border-cyan-400/60">
              <div className="relative">
                <Thumb item={item} className="h-40" />

                <div className="absolute top-3 left-3 flex flex-col gap-1">
                  {row.coldStart ? (
                    <div className="bg-slate-950/90 border border-slate-600 text-slate-300 text-[10px] font-black px-3 py-1 rounded-full">
                      Top rated
                    </div>
                  ) : (
                    <div className="bg-slate-950/90 backdrop-blur-md border border-fuchsia-400/40 text-fuchsia-300 text-[10px] font-black px-3 py-1 rounded-full flex items-center gap-1 shadow-lg">
                      <Sparkles className="w-3 h-3 fill-fuchsia-400" aria-hidden="true" />
                      {row.displayScore}% match
                    </div>
                  )}
                  {showLegacy && old !== null && (
                    <div className="bg-rose-950/90 border border-rose-500/40 text-rose-300 text-[9px] font-bold px-2.5 py-0.5 rounded-full">
                      old formula: {old}%
                    </div>
                  )}
                </div>

                <button onClick={() => toggleSave(item.id)} aria-label={isSaved ? 'Remove from saved' : 'Save'}
                  aria-pressed={isSaved}
                  className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md border transition ${
                    isSaved ? 'bg-pink-500 text-white border-pink-400 shadow-lg'
                            : 'bg-slate-950/70 text-slate-300 border-slate-700 hover:text-white'}`}>
                  <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-white' : ''}`} aria-hidden="true" />
                </button>

                <div className="absolute bottom-2.5 left-3 right-3 flex justify-between items-end gap-2">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-cyan-300 bg-slate-950/85 px-2 py-0.5 rounded-md border border-cyan-500/30">
                    {item.category}
                  </span>
                  <span className="text-[10px] font-extrabold text-emerald-300 bg-emerald-950/85 px-2 py-0.5 rounded-full border border-emerald-500/30 whitespace-nowrap">
                    {item.crowdPercent}% crowd
                  </span>
                </div>
              </div>

              <div className="p-4 space-y-2.5">
                <h3 className="font-extrabold text-sm text-white flex items-start justify-between gap-2">
                  {item.title}
                  <span className="text-xs text-amber-300 font-bold flex items-center gap-1 shrink-0">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" /> {item.rating}
                  </span>
                </h3>

                {/* The explanation. Previously computed and discarded. */}
                {reason ? (
                  <div className="bg-gradient-to-r from-fuchsia-950/50 to-indigo-950/50 p-2.5 rounded-2xl border border-fuchsia-500/30">
                    <div className="text-[9px] font-extrabold text-pink-300 uppercase tracking-wider flex items-center gap-1 mb-0.5">
                      <Zap className="w-3 h-3 text-pink-400" aria-hidden="true" /> Why this is here
                    </div>
                    <p className="text-[11px] text-slate-100 font-semibold leading-snug">{reason}</p>
                  </div>
                ) : (
                  <div className="bg-slate-950/70 p-2.5 rounded-2xl border border-slate-800">
                    <p className="text-[11px] text-slate-400 font-semibold">
                      Matches none of your active interests.
                    </p>
                  </div>
                )}

                {row.missing?.length > 0 && (
                  <p className="text-[10px] text-slate-400 font-medium">
                    Does not cover: {row.missing.join(', ')}
                  </p>
                )}

                <p className="text-[11px] text-slate-200 font-semibold leading-snug">{item.activitySuggestion}</p>

                <Provenance>
                  Sentiment and crowd figures are demo data, not a model.
                </Provenance>

                <div className="flex justify-between items-center text-[10px] pt-1">
                  <span className="text-slate-400 font-medium">
                    {item.estimatedDurationHours}h · {PRICE_TIERS[item.priceTier]}
                  </span>
                  <button onClick={() => onAdd(item.id)}
                    className="bg-gradient-to-r from-cyan-400 to-fuchsia-500 text-slate-950 font-black px-3.5 py-1.5 rounded-xl hover:scale-105 transition shadow-md">
                    + Add to Itinerary
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ================================================================== *
 * TAB — Itinerary. Now backed by state, with a real empty state.
 * ================================================================== */

const VIBES = ['All', 'Culture', 'Nightlife', 'Food', 'Nature'];
const MODES = [['classic', 'Classic'], ['hiddenGems', 'Hidden Gems'], ['crowdOptimized', 'Low Crowd']];
const TIME_SLOTS = ['09:00', '12:00', '15:00', '18:00', '21:00', 'Flexible'];

const startMinutes = (time) => {
  const m = String(time).match(/(\d{1,2}):(\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : 24 * 60;
};

function ItineraryTab({ itinerary, version, setVersion, vibe, setVibe, onRemove, onSetTime }) {
  const stops = [...itinerary[version]].sort(
    (a, b) => startMinutes(a.time) - startMinutes(b.time) || a.id - b.id,
  );
  const visible = stops.filter((s) => vibe === 'all' || s.vibe === vibe);

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/80 p-3.5 rounded-3xl border border-indigo-500/30 space-y-2 shadow-xl">
        <div className="flex justify-between items-center text-[11px]">
          <span className="flex items-center gap-1.5 font-bold text-cyan-300">
            <Filter className="w-3.5 h-3.5 text-pink-400" aria-hidden="true" /> Vibe filter
          </span>
          <span className="text-fuchsia-400 text-[10px] font-extrabold bg-fuchsia-500/10 px-2 py-0.5 rounded-full border border-fuchsia-500/20">
            {stops.length} stops
          </span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-0.5 no-scrollbar">
          {VIBES.map((v) => {
            const key = v.toLowerCase();
            return (
              <button key={v} onClick={() => setVibe(key)} aria-pressed={vibe === key}
                className={`px-3.5 py-1.5 rounded-full transition text-[10px] font-bold whitespace-nowrap ${
                  vibe === key ? 'bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white shadow-lg shadow-fuchsia-500/30'
                               : 'bg-slate-950/80 text-slate-300 border border-slate-800 hover:text-white'}`}>
                {v}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="text-[10px] font-extrabold text-cyan-300 uppercase tracking-widest pl-1 block">
          Itinerary mode
        </span>
        <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1.5 rounded-2xl border border-slate-800 shadow-inner">
          {MODES.map(([key, label]) => (
            <button key={key} onClick={() => setVersion(key)} aria-pressed={version === key}
              className={`py-2 rounded-xl transition text-center text-[11px] font-bold ${
                version === key ? 'bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white shadow-md'
                                : 'text-slate-400 hover:text-white'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3.5">
        {visible.length === 0 ? (
          /* Previously this rendered nothing at all, which read as a crash. */
          <div className="bg-slate-900/70 border border-dashed border-slate-700 rounded-3xl p-8 text-center space-y-2">
            <Compass className="w-10 h-10 text-slate-600 mx-auto" aria-hidden="true" />
            <p className="text-xs font-bold text-slate-300">
              Nothing in this mode matches the &ldquo;{vibe}&rdquo; filter.
            </p>
            <p className="text-[11px] text-slate-500 font-medium">
              Pick another vibe, switch mode, or add a spot from For You.
            </p>
            <button onClick={() => setVibe('all')} className="text-[10px] font-bold text-cyan-300 hover:underline">
              Clear filter
            </button>
          </div>
        ) : (
          visible.map((stop) => (
            <div key={stop.id} className="bg-slate-900/90 rounded-3xl overflow-hidden border border-fuchsia-500/25 shadow-xl">
              <div className="relative">
                <Thumb item={stop} className="h-32" />
                <div className="absolute top-3 left-3 bg-slate-950/90 backdrop-blur-md text-cyan-300 text-[10px] font-extrabold px-3 py-1 rounded-full flex items-center gap-1 border border-cyan-400/30 shadow-lg">
                  <Clock className="w-3 h-3 text-pink-400" aria-hidden="true" /> {stop.time}
                </div>
                <div className="absolute top-3 right-3 bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 text-[10px] font-black px-3 py-1 rounded-full">
                  {pct(stop.sentimentScore)}%
                </div>
                {stop.addedByUser && (
                  <div className="absolute bottom-2 left-3 bg-cyan-400 text-slate-950 text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                    added by you
                  </div>
                )}
              </div>

              <div className="p-4 space-y-2.5">
                <div>
                  <h3 className="font-extrabold text-sm text-white">{stop.title}</h3>
                  <span className="text-[10px] font-extrabold text-pink-400 bg-pink-500/10 border border-pink-500/20 px-2.5 py-0.5 rounded-full inline-block mt-1">
                    {stop.category}
                  </span>
                </div>

                <div className="bg-slate-950/80 p-2.5 rounded-2xl border border-slate-800 text-[11px] text-slate-200 font-medium">
                  {stop.reviewHighlights}
                </div>

                <div className="flex justify-between items-center text-[11px] pt-2 border-t border-slate-800">
                  <span className="text-slate-400 font-medium flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" /> Predicted traffic
                  </span>
                  <span className={`font-bold px-3 py-0.5 rounded-full text-[10px] ${
                    stop.predictedCrowd > 70 ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                             : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'}`}>
                    {stop.predictedCrowd}%
                  </span>
                </div>

                <label className="flex items-center justify-between gap-2 text-[10px] font-bold text-slate-300">
                  Time
                  <select value={stop.time}
                    onChange={(e) => onSetTime(version, stop.id, e.target.value)}
                    className="bg-slate-950 border border-slate-700 text-white rounded-xl px-2 py-1 font-semibold">
                    {(TIME_SLOTS.includes(stop.time) ? TIME_SLOTS : [stop.time, ...TIME_SLOTS]).map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </label>

                <button onClick={() => onRemove(version, stop.id)}
                  className="w-full bg-rose-500/15 text-rose-300 border border-rose-500/40 text-[10px] font-bold py-2 rounded-xl flex items-center justify-center gap-1">
                  <Trash2 className="w-3 h-3" aria-hidden="true" /> Remove
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ================================================================== *
 * TAB — Crowds. Hardcoded literals, labelled as such.
 * ================================================================== */

const HOURLY = [
  { hour: '10:00', load: 40 }, { hour: '12:00', load: 85 }, { hour: '14:00', load: 95 },
  { hour: '16:00', load: 30 }, { hour: '18:00', load: 20 }, { hour: '20:00', load: 60 },
];

function ForecastTab() {
  const quietest = HOURLY.reduce((a, b) => (b.load < a.load ? b : a));
  const barClass = (load) =>
    load >= 80 ? 'bg-gradient-to-t from-rose-600 to-pink-500 shadow-[0_0_12px_rgba(244,63,94,0.4)]'
    : load >= 50 ? 'bg-gradient-to-t from-indigo-600 to-fuchsia-500'
    : 'bg-gradient-to-t from-emerald-500 to-cyan-400 shadow-[0_0_12px_rgba(52,211,153,0.4)]';

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/90 p-4 rounded-3xl border border-cyan-500/30 space-y-3.5 shadow-xl">
        <div className="flex items-center gap-2 text-sm font-black text-white">
          <TrendingUp className="w-4 h-4 text-cyan-400" aria-hidden="true" /> Hourly Foot-Traffic
        </div>

        <Provenance>
          These six values are <b>hardcoded literals</b>, not a forecast. No model has been trained and no
          historical data has been used. Replace them before describing this as prediction.
        </Provenance>

        <div className="flex justify-between text-[11px]">
          <span className="text-slate-400 font-medium">Acropolis landmark</span>
          <span className="text-cyan-300 font-extrabold">Quietest: {quietest.hour}</span>
        </div>

        <div className="h-40 bg-slate-950 rounded-2xl p-3.5 flex items-end justify-between gap-2 border border-slate-800 shadow-inner">
          {HOURLY.map((b) => (
            <div key={b.hour} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
              <span className="text-[9px] font-bold text-slate-300">{b.load}%</span>
              <div style={{ height: `${b.load}%` }} className={`w-full rounded-t-lg transition-all ${barClass(b.load)}`} />
              <span className="text-[9px] font-semibold text-slate-400">{b.hour}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-gradient-to-r from-emerald-950/50 via-slate-900 to-indigo-950/40 border border-emerald-500/40 p-4 rounded-3xl flex items-start gap-3 shadow-xl">
        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-xs space-y-1">
          <span className="font-extrabold text-emerald-300">Schedule insight</span>
          <p className="text-slate-200 text-[11px] leading-relaxed font-medium">
            The lowest value in the series above is {quietest.hour} at {quietest.load}%. This is arithmetic over
            placeholder numbers, not a saving the system has measured.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== *
 * TAB — Add Gem. The form now keeps what you type.
 * ================================================================== */

function AddSpotTab({ gems, onSubmit }) {
  const [name, setName] = useState('');
  const [tags, setTags] = useState('');

  const submit = () => {
    if (!name.trim()) return;
    onSubmit({ name: name.trim(), tags });
    setName('');
    setTags('');
  };

  return (
    <div className="bg-slate-900/90 p-4 rounded-3xl border border-pink-500/30 space-y-3.5 shadow-xl">
      <div className="flex items-center gap-2 text-sm font-black text-white">
        <PlusCircle className="w-4 h-4 text-pink-400" aria-hidden="true" /> Contribute a Hidden Gem
      </div>

      <Provenance>
        Submissions stay in memory for this session. <b>No NLP verification runs</b> and there is no backend.
        The previous build discarded this form&rsquo;s input entirely.
      </Provenance>

      <form className="space-y-3 pt-1 text-xs" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <div>
          <label htmlFor="gem-name" className="block text-slate-300 mb-1 font-semibold">Spot name</label>
          <input id="gem-name" type="text" value={name} onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Secret Rooftop Corner"
            className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-3 text-white placeholder-slate-500 focus:outline-none focus:border-fuchsia-500 font-medium" />
        </div>

        <div>
          <label htmlFor="gem-tags" className="block text-slate-300 mb-1 font-semibold">
            Vibe tags (comma separated)
          </label>
          <input id="gem-tags" type="text" value={tags} onChange={(e) => setTags(e.target.value)}
            placeholder="Cozy Cafes, Hidden Nightlife"
            className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-3 text-white placeholder-slate-500 focus:outline-none focus:border-fuchsia-500 font-medium" />
        </div>

        <div>
          <span className="block text-slate-300 mb-1 font-semibold">Photo</span>
          <div className="border border-dashed border-fuchsia-500/40 bg-slate-950/80 p-5 rounded-2xl flex flex-col items-center justify-center text-slate-400 gap-1.5">
            <Camera className="w-6 h-6 text-fuchsia-400" aria-hidden="true" />
            <span className="text-[11px] font-semibold text-slate-400">Upload not implemented</span>
          </div>
        </div>

        <button type="submit" disabled={!name.trim()}
          className="w-full bg-gradient-to-r from-fuchsia-500 via-pink-500 to-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed text-white py-3 rounded-2xl font-black transition shadow-lg shadow-fuchsia-500/30 text-xs uppercase tracking-wider mt-2">
          Submit
        </button>
      </form>

      {gems.length > 0 && (
        <div className="space-y-2 pt-1">
          <span className="text-[10px] font-extrabold text-cyan-300 uppercase tracking-wider">
            Your submissions ({gems.length})
          </span>
          {gems.map((g) => (
            <div key={g.id} className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 space-y-1">
              <div className="flex justify-between items-start gap-2">
                <span className="text-xs font-bold text-white">{g.name}</span>
                <span className="text-[9px] font-black uppercase tracking-wider text-amber-300 bg-amber-950/50 border border-amber-500/30 px-2 py-0.5 rounded-full whitespace-nowrap">
                  pending
                </span>
              </div>
              {g.tags && (
                <div className="flex flex-wrap gap-1">
                  {g.tags.split(',').map((t) => t.trim()).filter(Boolean).map((t) => (
                    <span key={t} className="text-[9px] font-bold text-fuchsia-300 bg-fuchsia-500/10 border border-fuchsia-500/25 px-2 py-0.5 rounded-full">
                      {t}
                    </span>
                  ))}
                </div>
              )}
              <p className="text-[10px] text-slate-500 font-medium">
                Held in this browser session only.
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ================================================================== *
 * TAB — Profile
 * ================================================================== */

function ProfileTab({ interests, settings, toggleSetting, gems, saved, onGo, onUnsave }) {
  const rows = [
    ['notifications', 'Push Notifications', Bell, 'text-cyan-400'],
    ['crowdAlerts', 'Crowd Alerts', Users, 'text-pink-400'],
    ['locationServices', 'Location Services', MapPin, 'text-emerald-400'],
  ];

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/90 p-4 rounded-3xl border border-fuchsia-500/30 flex items-center gap-3.5 shadow-xl">
        <div className="w-12 h-12 p-0.5 rounded-full bg-gradient-to-tr from-cyan-400 via-fuchsia-500 to-pink-500 shadow-lg shadow-fuchsia-500/30">
          <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center text-white font-black text-base">
            AM
          </div>
        </div>
        <div>
          <h2 className="font-extrabold text-sm text-white">Alex Miller</h2>
          <p className="text-xs text-cyan-300 font-semibold">
            {gems.length} gems submitted · {saved.length} saved
          </p>
        </div>
      </div>

      <div className="bg-slate-900/90 p-4 rounded-3xl border border-slate-800 space-y-2 shadow-xl">
        <h3 className="text-xs font-black text-cyan-300 uppercase tracking-widest">Saved places</h3>
        {saved.length === 0 ? (
          <p className="text-[11px] text-slate-500 font-medium">
            Nothing saved yet. Bookmark a place in For You.
          </p>
        ) : (
          saved.map((id) => {
            const item = byId(id);
            if (!item) return null;
            return (
              <div key={id} className="flex items-center justify-between gap-2 bg-slate-950/70 border border-slate-800 rounded-2xl px-3 py-2">
                <span className="text-[11px] font-bold text-white">{item.title}</span>
                <button onClick={() => onUnsave(id)} className="text-[10px] font-bold text-rose-300">
                  Unsave
                </button>
              </div>
            );
          })
        )}
      </div>

      <div className="bg-slate-900/90 p-4 rounded-3xl border border-indigo-500/30 space-y-2.5 shadow-xl">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-black text-cyan-300 uppercase tracking-widest">Active interest tags</h3>
          <button onClick={() => onGo('recommendations')}
            className="text-[10px] text-pink-400 font-bold hover:underline flex items-center gap-0.5">
            Edit tags <Sliders className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {interests.length === 0 ? (
            <span className="text-[11px] text-slate-500 font-medium">
              No active interests — recommendations fall back to ratings.
            </span>
          ) : (
            interests.map((interest) => (
              <span key={interest} className="bg-fuchsia-500/15 border border-fuchsia-500/30 text-fuchsia-300 px-3 py-1 rounded-full text-[10px] font-bold flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5 text-pink-400" aria-hidden="true" /> {interest}
              </span>
            ))
          )}
        </div>
      </div>

      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 divide-y divide-slate-800/80 shadow-xl overflow-hidden text-xs font-medium">
        {rows.map(([key, label, Icon, color]) => (
          <div key={key} className="p-3.5 flex justify-between items-center">
            <span className="flex items-center gap-2 text-slate-200">
              <Icon className={`w-4 h-4 ${color}`} aria-hidden="true" /> {label}
            </span>
            <button onClick={() => toggleSetting(key)} role="switch" aria-checked={settings[key]} aria-label={label}
              className={`w-9 h-5 rounded-full transition p-0.5 flex items-center ${
                settings[key] ? 'bg-gradient-to-r from-fuchsia-500 to-indigo-600 justify-end'
                              : 'bg-slate-800 justify-start'}`}>
              <span className="w-4 h-4 rounded-full bg-white shadow-md" />
            </button>
          </div>
        ))}
        <div className="p-3.5 flex justify-between items-center">
          <span className="flex items-center gap-2 text-slate-200">
            <Globe className="w-4 h-4 text-cyan-400" aria-hidden="true" /> Preferred Currency
          </span>
          <span className="text-cyan-300 font-bold">{settings.currency}</span>
        </div>
      </div>

      <p className="text-[10px] text-slate-500 font-medium px-1 leading-relaxed">
        Toggles affect this session only. No notification, location or alert system is connected.
      </p>
    </div>
  );
}

/* ================================================================== *
 * Shell
 * ================================================================== */

const NAV = [
  ['chat', 'AI Chat', MessageSquare],
  ['recommendations', 'For You', Flame],
  ['itinerary', 'Itinerary', Compass],
  ['forecast', 'Crowds', TrendingUp],
  ['addSpot', 'Add Gem', PlusCircle],
  ['profile', 'Profile', User],
];

const initialItinerary = () => ({
  classic: [toStop(byId(104), '19:00 - 21:30'), toStop(byId(102), '22:00 - 00:30')],
  hiddenGems: [toStop(byId(102), '21:00 - 23:30'), toStop(byId(103), '10:00 - 11:30')],
  crowdOptimized: [toStop(byId(104), '16:30 - 18:30 (Smart Slot)')],
});

export default function App() {
  const [activeTab, setActiveTab] = useState('recommendations');
  const [selectedVersion, setSelectedVersion] = useState('hiddenGems');
  const [selectedVibe, setSelectedVibe] = useState('all');
  const [showLegacy, setShowLegacy] = useState(false);

  const [userInterests, setUserInterests] = useState([
    'Photography', 'Cozy Cafes', 'Hidden Nightlife', 'Art & Culture',
  ]);

  // Previously seeded with [2, 4]: ids from the itinerary, while the bookmark
  // buttons live on catalog items 101-105. The pre-saved state was unreachable.
  const [savedSpots, setSavedSpots] = useState([]);
  const [itinerary, setItinerary] = useState(initialItinerary);
  const [gems, setGems] = useState([]);

  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    {
      id: 1, sender: 'ai',
      text: 'Hello Alex! Where are you traveling next? Toggle your interests in "For You" and the ranking updates live.',
      timestamp: '10:00 AM',
    },
  ]);
  const [isGenerating, setIsGenerating] = useState(false);

  const [toastMessage, setToastMessage] = useState(null);
  const [settings, setSettings] = useState({
    notifications: true, crowdAlerts: true, locationServices: true, currency: 'EUR (€)',
  });

  const triggerToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  }, []);

  const toggleInterestTag = (tagId) =>
    setUserInterests((prev) => (prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]));

  const toggleSaveSpot = (id) =>
    setSavedSpots((prev) => {
      const had = prev.includes(id);
      triggerToast(had ? 'Removed from saved' : 'Saved');
      return had ? prev.filter((x) => x !== id) : [...prev, id];
    });

  const toggleSetting = (key) => setSettings((prev) => ({ ...prev, [key]: !prev[key] }));

  /** Previously showed a toast and changed tab without adding anything. */
  const addToItinerary = (itemId) => {
    const item = byId(itemId);
    if (!item) return;
    if (itinerary[selectedVersion].some((s) => s.id === itemId)) {
      triggerToast('Already in this itinerary');
      return;
    }
    setItinerary((prev) => ({
      ...prev,
      [selectedVersion]: [...prev[selectedVersion], toStop(item, 'Flexible', true)],
    }));
    setSelectedVibe('all');       // otherwise an active filter can hide what was just added
    setActiveTab('itinerary');
    triggerToast(`Added to ${selectedVersion}`);
  };

  const removeFromItinerary = (version, id) => {
    setItinerary((prev) => ({ ...prev, [version]: prev[version].filter((s) => s.id !== id) }));
    triggerToast('Removed');
  };

  const setStopTime = (version, id, time) => {
    setItinerary((prev) => ({
      ...prev,
      [version]: prev[version].map((s) => (s.id === id ? { ...s, time } : s)),
    }));
  };

  const addGem = ({ name, tags }) => {
    setGems((prev) => [...prev, { id: Date.now(), name, tags }]);
    triggerToast('Saved to this session');
  };

  const handleSendMessage = (textToSend) => {
    const query = (textToSend || chatInput).trim();
    if (!query) return;

    const stamp = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setChatMessages((prev) => [...prev, { id: Date.now(), sender: 'user', text: query, timestamp: stamp() }]);
    setChatInput('');
    setIsGenerating(true);

    setTimeout(() => {
      const inferred = tagsFromQuery(query);
      const profile = inferred.length ? inferred : userInterests;
      const model = fitIdf(CATALOG);
      const top = rank(CATALOG, profile, model)[0];
      const score = top.displayScore === null ? 'top rating' : `${top.displayScore}%`;
      const text = inferred.length
        ? `Simulated response. From that sentence I read ${inferred.join(', ')}. Closest place: "${top.item.title}" at ${score}. That number comes from the real scoring model, not from a language model.`
        : `Simulated response. That sentence did not match a known interest, so this used your For You tags. Top match: "${top.item.title}" at ${score}.`;
      setIsGenerating(false);
      setChatMessages((prev) => [...prev, {
        id: Date.now() + 1, sender: 'ai', hasAction: true, timestamp: stamp(),
        text,
      }]);
    }, 900);
  };

  return (
    <div className="flex justify-center items-start min-h-screen bg-slate-950 p-2 sm:p-6 font-sans text-slate-100 selection:bg-fuchsia-500 selection:text-white">
      <div className="w-full max-w-md bg-gradient-to-b from-indigo-950 via-slate-950 to-slate-900 text-slate-100 rounded-[44px] shadow-[0_0_50px_rgba(168,85,247,0.3)] border-[5px] border-slate-800/90 h-[860px] flex flex-col overflow-hidden relative">

        {toastMessage && (
          <div role="status"
            className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-fuchsia-600 to-indigo-600 text-white text-xs font-bold px-4 py-2 rounded-full shadow-2xl flex items-center gap-2 border border-fuchsia-400/40">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            {toastMessage}
          </div>
        )}

        <header className="px-5 py-3.5 bg-slate-950/80 backdrop-blur-xl border-b border-fuchsia-500/20 flex justify-between items-center z-20 shadow-lg shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-fuchsia-500 via-pink-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-fuchsia-500/40">
              <Sparkles className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent">
                TripVibe AI
              </h1>
              <p className="text-[10px] font-semibold text-cyan-300/80 flex items-center gap-1">
                <MapPin className="w-2.5 h-2.5 text-pink-400" aria-hidden="true" /> Athens · Prototype
              </p>
            </div>
          </div>
          {/* Previously "AI Engine Active", which claimed a running system. */}
          <div className="flex items-center gap-1.5 bg-amber-500/15 border border-amber-400/40 text-amber-300 px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider">
            Demo data
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 space-y-4 pb-28 no-scrollbar">
          {activeTab === 'chat' && (
            <ChatTab messages={chatMessages} generating={isGenerating} input={chatInput}
              setInput={setChatInput} onSend={handleSendMessage} onGo={setActiveTab} />
          )}
          {activeTab === 'recommendations' && (
            <RecommendationsTab interests={userInterests} toggleInterest={toggleInterestTag}
              showLegacy={showLegacy} setShowLegacy={setShowLegacy}
              saved={savedSpots} toggleSave={toggleSaveSpot} onAdd={addToItinerary} />
          )}
          {activeTab === 'itinerary' && (
            <ItineraryTab itinerary={itinerary} version={selectedVersion} setVersion={setSelectedVersion}
              vibe={selectedVibe} setVibe={setSelectedVibe} onRemove={removeFromItinerary} onSetTime={setStopTime} />
          )}
          {activeTab === 'forecast' && <ForecastTab />}
          {activeTab === 'addSpot' && <AddSpotTab gems={gems} onSubmit={addGem} />}
          {activeTab === 'profile' && (
            <ProfileTab interests={userInterests} settings={settings} toggleSetting={toggleSetting}
              gems={gems} saved={savedSpots} onGo={setActiveTab} onUnsave={toggleSaveSpot} />
          )}
        </main>

        <nav aria-label="Main" className="absolute bottom-0 inset-x-0 bg-slate-950/95 backdrop-blur-xl border-t border-fuchsia-500/20 p-2 flex justify-around items-center z-30 shadow-2xl">
          {NAV.map(([key, label, Icon]) => (
            <button key={key} onClick={() => setActiveTab(key)} aria-current={activeTab === key ? 'page' : undefined}
              className={`flex flex-col items-center gap-1 text-[9px] font-bold transition px-2 py-1 ${
                activeTab === key ? 'text-fuchsia-400 font-extrabold scale-110'
                                  : 'text-slate-400 hover:text-slate-200'}`}>
              <Icon className="w-4 h-4" aria-hidden="true" /> {label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
