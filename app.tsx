import React, { useState, useMemo } from 'react';
import { 
  Sparkles, Compass, TrendingUp, PlusCircle, User, Star, 
  Users, Clock, Filter, Camera, Send, MessageSquare, Bell, 
  MapPin, Globe, Heart, CheckCircle2, Zap, Search, Bookmark,
  Sliders, Music, Coffee, Flame, Utensils, Footprints, Layers, RefreshCw
} from 'lucide-react';

export default function App() {
  // Navigation & Primary App State
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'itinerary' | 'recommendations' | 'forecast' | 'addSpot' | 'profile'
  const [selectedVersion, setSelectedVersion] = useState('hiddenGems'); // 'classic' | 'hiddenGems' | 'crowdOptimized'
  const [selectedVibe, setSelectedVibe] = useState('all');
  const [savedSpots, setSavedSpots] = useState([2, 4]); // Pre-saved spot IDs

  // User Dynamic Interest Tags state (For Personalized Recommender Engine)
  const [userInterests, setUserInterests] = useState([
    'Photography', 'Cozy Cafes', 'Hidden Nightlife', 'Art & Culture'
  ]);

  const allAvailableInterests = [
    { id: 'Photography', label: '📸 Photography', color: 'from-pink-500 to-rose-500' },
    { id: 'Cozy Cafes', label: '☕ Cozy Cafes', color: 'from-amber-500 to-orange-500' },
    { id: 'Hidden Nightlife', label: '🎷 Hidden Nightlife', color: 'from-purple-500 to-indigo-500' },
    { id: 'Art & Culture', label: '🎭 Art & Culture', color: 'from-cyan-500 to-blue-500' },
    { id: 'Budget Eats', label: '🌮 Budget Eats', color: 'from-emerald-500 to-teal-500' },
    { id: 'Nature & Views', label: '🌿 Nature & Views', color: 'from-green-500 to-emerald-600' },
    { id: 'Vintage Shopping', label: '🛍️ Vintage Shopping', color: 'from-fuchsia-500 to-pink-600' }
  ];

  // AI Chat State
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    {
      id: 1,
      sender: 'ai',
      text: "Hello Alex! ⚡ Where are you traveling next? I can craft hidden gem itineraries or tailor specific activities to your vibe!",
      timestamp: '10:00 AM'
    }
  ]);
  const [isGenerating, setIsGenerating] = useState(false);

  // Form Submission Toast state
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  // Settings Toggles State
  const [settings, setSettings] = useState({
    notifications: true,
    crowdAlerts: true,
    locationServices: true,
    currency: 'EUR (€)'
  });

  // Recommender Engine Database - Personalization based on User Interests & Vibe
  const personalizedDatabase = [
    {
      id: 101,
      title: "Anafiotika Secret Village Alleyways",
      category: "Nature & Views • Photography",
      tags: ['Photography', 'Nature & Views', 'Art & Culture'],
      rating: 4.9,
      matchScore: 98,
      vibe: "nature",
      activitySuggestion: "Golden Hour Sunset Walk & Cycladic Architecture Photography",
      NLPInsight: "99% positive feedback for peaceful atmosphere away from urban noise.",
      image: "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=600&auto=format&fit=crop",
      estimatedDuration: "1.5 hrs",
      crowdLevel: "Low Traffic (14%)",
      price: "Free Access"
    },
    {
      id: 102,
      title: "Underground Vinyl & Speakeasy Bar",
      category: "Hidden Nightlife • Jazz",
      tags: ['Hidden Nightlife', 'Art & Culture'],
      rating: 4.8,
      matchScore: 95,
      vibe: "nightlife",
      activitySuggestion: "Late-night Craft Cocktail Tasting accompanied by Retro Vinyl DJ sets",
      NLPInsight: "Voted Top Hidden Gem by local musicians for intimate acoustics.",
      image: "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=600&auto=format&fit=crop",
      estimatedDuration: "2.5 hrs",
      crowdLevel: "Moderate (45%)",
      price: "€€"
    },
    {
      id: 103,
      title: "Roaster's Secret Courtyard Cafe",
      category: "Cozy Cafes • Specialty Coffee",
      tags: ['Cozy Cafes', 'Budget Eats'],
      rating: 4.9,
      matchScore: 92,
      vibe: "food",
      activitySuggestion: "Single-Origin Pour Over & Warm Artisanal Pastry Tasting Session",
      NLPInsight: "NLP Sentiment highlights organic roast aroma and lush garden seating.",
      image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&auto=format&fit=crop",
      estimatedDuration: "1 hr",
      crowdLevel: "Very Low (18%)",
      price: "€"
    },
    {
      id: 104,
      title: "Contemporary Roof Sculpture Garden",
      category: "Art & Culture • Views",
      tags: ['Art & Culture', 'Photography', 'Nature & Views'],
      rating: 4.7,
      matchScore: 89,
      vibe: "culture",
      activitySuggestion: "Interactive Modern Sculpture Exhibit with 360 Panorama City Views",
      NLPInsight: "Visitors highlight zero queues and curated open-air installations.",
      image: "https://images.unsplash.com/photo-1555992336-fb0d29498b13?w=600&auto=format&fit=crop",
      estimatedDuration: "2 hrs",
      crowdLevel: "Optimal Slot (25%)",
      price: "€€"
    },
    {
      id: 105,
      title: "Monastiraki Vintage Treasures Bazaar",
      category: "Vintage Shopping • Street Food",
      tags: ['Vintage Shopping', 'Budget Eats'],
      rating: 4.6,
      matchScore: 86,
      vibe: "food",
      activitySuggestion: "Retro Camera Hunting & Artisanal Greek Souvlaki Tasting",
      NLPInsight: "High sentiment for unique rare finds and authentic local street food.",
      image: "https://images.unsplash.com/photo-1533105079780-92b9be482077?w=600&auto=format&fit=crop",
      estimatedDuration: "2 hrs",
      crowdLevel: "Moderate (55%)",
      price: "€"
    }
  ];

  // Dynamic Filtering based on active interest tags
  const filteredRecommendations = useMemo(() => {
    return personalizedDatabase.map(item => {
      // Calculate dynamic match score based on overlap with user interests
      const shared = item.tags.filter(t => userInterests.includes(t));
      const calculatedScore = userInterests.length > 0 
        ? Math.min(99, Math.max(70, Math.round((shared.length / userInterests.length) * 40 + 60)))
        : item.matchScore;

      return { ...item, dynamicScore: calculatedScore, matches: shared };
    }).sort((a, b) => b.dynamicScore - a.dynamicScore);
  }, [userInterests]);

  // Sample Mock Data - Itineraries
  const itineraryData = {
    classic: [
      {
        id: 1,
        title: "National Theater of Greece",
        category: "Theater & Culture",
        time: "19:00 - 21:30",
        sentimentScore: 98,
        reviewHighlights: "98% Positive Sentiment: Praised by 1,200+ reviews for world-class acoustics & production.",
        predictedCrowd: 42,
        crowdStatus: "Moderate Traffic",
        vibe: "culture",
        image: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=500&auto=format&fit=crop"
      },
      {
        id: 2,
        title: "The Clumsies Speakeasy",
        category: "Cocktail Bar & Nightlife",
        time: "22:00 - 00:30",
        sentimentScore: 96,
        reviewHighlights: "Voted Top Global Bar. Neon atmosphere & vibrant energy.",
        predictedCrowd: 84,
        crowdStatus: "Peak Crowd Expected",
        vibe: "nightlife",
        image: "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=500&auto=format&fit=crop"
      }
    ],
    hiddenGems: [
      {
        id: 3,
        title: "Secret Rooftop Jazz Courtyard",
        category: "Live Music & Bar",
        time: "21:00 - 23:30",
        sentimentScore: 99,
        reviewHighlights: "Crowdsourced gem. Panoramic Acropolis view bathed in ambient glow.",
        predictedCrowd: 18,
        crowdStatus: "Low Traffic (Hidden Gem)",
        vibe: "nightlife",
        image: "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=500&auto=format&fit=crop"
      },
      {
        id: 4,
        title: "Artisan Sourdough & Specialty Cafe",
        category: "Local Dining",
        time: "10:00 - 11:30",
        sentimentScore: 94,
        reviewHighlights: "Verified Local Favorite. NLP Sentiment notes organic sourdough & roasts.",
        predictedCrowd: 15,
        crowdStatus: "Very Low Crowd",
        vibe: "food",
        image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=500&auto=format&fit=crop"
      }
    ],
    crowdOptimized: [
      {
        id: 5,
        title: "Acropolis Museum (Off-Peak Slot)",
        category: "Museum / Landmark",
        time: "16:30 - 18:30 (Smart Slot)",
        sentimentScore: 97,
        reviewHighlights: "Foot-traffic predictive model identified 62% lower queue time.",
        predictedCrowd: 22,
        crowdStatus: "Optimal Low-Traffic Slot",
        vibe: "culture",
        image: "https://images.unsplash.com/photo-1555992336-fb0d29498b13?w=500&auto=format&fit=crop"
      }
    ]
  };

  const quickPrompts = [
    "Rome: secret rooftops & cozy dining",
    "Paris: Authentic dining, zero queues",
    "Athens: Neon bars & live jazz gems"
  ];

  const handleSendMessage = (textToSend) => {
    const query = textToSend || chatInput;
    if (!query.trim()) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setIsGenerating(true);

    setTimeout(() => {
      const aiResponse = {
        id: Date.now() + 1,
        sender: 'ai',
        text: `⚡ I parsed venue reviews & live crowd algorithms for "${query}". Your tailored recommendations & 3-version itinerary are ready!`,
        hasAction: true,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, aiResponse]);
      setIsGenerating(false);
    }, 1200);
  };

  const toggleInterestTag = (tagId) => {
    setUserInterests(prev => 
      prev.includes(tagId) ? prev.filter(t => t !== tagId) : [...prev, tagId]
    );
  };

  const toggleSaveSpot = (id) => {
    setSavedSpots(prev => {
      const exists = prev.includes(id);
      if (exists) {
        triggerToast("Removed from saved list");
        return prev.filter(item => item !== id);
      } else {
        triggerToast("Saved to your trip itinerary!");
        return [...prev, id];
      }
    });
  };

  const toggleSetting = (key) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-slate-950 p-2 sm:p-6 font-sans text-slate-100 selection:bg-fuchsia-500 selection:text-white">
      {/* Phone Mockup Frame */}
      <div className="w-full max-w-md bg-gradient-to-b from-indigo-950 via-slate-950 to-slate-900 text-slate-100 rounded-[44px] shadow-[0_0_50px_rgba(168,85,247,0.3)] border-[5px] border-slate-800/90 h-[860px] flex flex-col overflow-hidden relative">
        
        {/* Floating Notification Toast */}
        {showToast && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-fuchsia-600 to-indigo-600 text-white text-xs font-bold px-4 py-2 rounded-full shadow-2xl flex items-center gap-2 border border-fuchsia-400/40 animate-bounce">
            <Sparkles className="w-3.5 h-3.5" />
            {toastMessage}
          </div>
        )}

        {/* Top Header */}
        <header className="px-5 py-3.5 bg-slate-950/80 backdrop-blur-xl border-b border-fuchsia-500/20 flex justify-between items-center z-20 shadow-lg">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-fuchsia-500 via-pink-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-fuchsia-500/40">
              <Sparkles className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent">
                TripVibe AI
              </h1>
              <p className="text-[10px] font-semibold text-cyan-300/80 flex items-center gap-1">
                <MapPin className="w-2.5 h-2.5 text-pink-400" /> Athens • Personalized Guide
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-1.5 bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 px-3 py-1 rounded-full text-[10px] font-bold shadow-[0_0_15px_rgba(16,185,129,0.25)]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            AI Engine Active
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 space-y-4 pb-24 no-scrollbar">
          
          {/* TAB 1: AI ASSISTANT CHAT */}
          {activeTab === 'chat' && (
            <div className="flex flex-col h-full justify-between space-y-4">
              <div className="space-y-3">
                <div className="bg-gradient-to-r from-indigo-900/60 via-fuchsia-950/40 to-slate-900/80 border border-fuchsia-500/30 p-4 rounded-3xl text-xs space-y-2 shadow-xl backdrop-blur-md">
                  <div className="flex items-center justify-between text-cyan-300 font-bold text-xs">
                    <span className="flex items-center gap-1.5 uppercase tracking-wider">
                      <Zap className="w-4 h-4 text-fuchsia-400" /> Conversational Trip Architect
                    </span>
                  </div>
                  <p className="text-slate-200 text-[11px] leading-relaxed font-medium">
                    Tell TripVibe AI your destination, mood, or budget. We parse real-time sentiment & crowd algorithms to recommend places and generate tailored itineraries.
                  </p>
                </div>

                {/* Messages List */}
                <div className="space-y-3 pt-1">
                  {chatMessages.map((msg) => (
                    <div 
                      key={msg.id} 
                      className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                    >
                      <div 
                        className={`max-w-[88%] p-4 rounded-3xl text-xs leading-relaxed font-medium ${
                          msg.sender === 'user' 
                            ? 'bg-gradient-to-r from-fuchsia-600 via-pink-600 to-indigo-600 text-white rounded-br-none shadow-lg' 
                            : 'bg-slate-900/90 text-slate-100 border border-indigo-500/30 rounded-bl-none shadow-xl'
                        }`}
                      >
                        {msg.text}

                        {msg.hasAction && (
                          <div className="grid grid-cols-2 gap-2 mt-3 pt-2 border-t border-white/20">
                            <button 
                              onClick={() => setActiveTab('recommendations')}
                              className="bg-white/20 hover:bg-white/30 text-white py-2 px-2.5 rounded-xl font-bold flex items-center justify-center gap-1 text-[10px] transition"
                            >
                              <Flame className="w-3.5 h-3.5 text-pink-300" /> View For You
                            </button>
                            <button 
                              onClick={() => setActiveTab('itinerary')}
                              className="bg-gradient-to-r from-cyan-400 to-fuchsia-500 text-slate-950 font-black py-2 px-2.5 rounded-xl flex items-center justify-center gap-1 text-[10px] shadow-md transition"
                            >
                              <Compass className="w-3.5 h-3.5" /> Itineraries
                            </button>
                          </div>
                        )}
                      </div>
                      <span className="text-[9px] text-slate-400 font-medium mt-1 px-2">{msg.timestamp}</span>
                    </div>
                  ))}

                  {isGenerating && (
                    <div className="flex items-center gap-2.5 text-xs text-cyan-300 bg-indigo-950/70 p-3.5 rounded-3xl w-fit border border-cyan-400/40 shadow-lg">
                      <Sparkles className="w-4 h-4 animate-spin text-fuchsia-400" />
                      <span className="font-semibold">Synthesizing Recommendations & Crowd Models...</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Prompts & Chat Input */}
              <div className="pt-2 space-y-2.5">
                <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                  {quickPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(prompt)}
                      className="text-[10px] font-semibold whitespace-nowrap bg-slate-900/90 hover:bg-slate-800 text-cyan-200 border border-cyan-500/30 px-3 py-1.5 rounded-full transition shadow-md"
                    >
                      ✨ {prompt}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 bg-slate-900/95 border border-fuchsia-500/40 rounded-3xl p-2 pl-4 shadow-xl focus-within:border-cyan-400 transition">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Describe your trip vibe or interests..."
                    className="w-full bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none font-medium"
                  />
                  <button
                    onClick={() => handleSendMessage()}
                    className="bg-gradient-to-r from-fuchsia-500 to-indigo-600 p-2.5 rounded-2xl text-white shadow-lg shadow-fuchsia-500/40 hover:scale-105 transition"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: RECOMMENDER ENGINE (FOR YOU) - NEW ENHANCEMENT */}
          {activeTab === 'recommendations' && (
            <div className="space-y-4">
              {/* Header Box */}
              <div className="bg-gradient-to-r from-indigo-950/80 via-fuchsia-950/60 to-slate-900 border border-fuchsia-500/30 p-4 rounded-3xl space-y-3 shadow-xl backdrop-blur-md">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-fuchsia-400 animate-bounce" />
                    <h2 className="text-sm font-black text-white">AI Recommender Hub</h2>
                  </div>
                  <span className="text-[10px] bg-fuchsia-500/20 text-fuchsia-300 font-extrabold px-2.5 py-0.5 rounded-full border border-fuchsia-500/30">
                    Real-Time Matching
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-medium leading-relaxed">
                  Toggle your active interest tags below. Our AI recommendation system dynamically updates place matches, secret gems & tailored activities!
                </p>

                {/* Interactive Interest Tags Filter */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-extrabold text-cyan-300 uppercase tracking-wider block">
                    Your Vibe & Interest Tags:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {allAvailableInterests.map((interest) => {
                      const isActive = userInterests.includes(interest.id);
                      return (
                        <button
                          key={interest.id}
                          onClick={() => toggleInterestTag(interest.id)}
                          className={`text-[10px] font-bold px-3 py-1.5 rounded-full border transition flex items-center gap-1 ${
                            isActive
                              ? `bg-gradient-to-r ${interest.color} text-white border-transparent shadow-md scale-105`
                              : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:text-slate-200'
                          }`}
                        >
                          {interest.label}
                          {isActive && <CheckCircle2 className="w-3 h-3 text-white ml-0.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Recommended Cards */}
              <div className="space-y-3.5">
                <div className="flex justify-between items-center px-1">
                  <span className="text-[11px] font-extrabold text-slate-300 uppercase tracking-widest flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-pink-400" /> Tailored For You ({filteredRecommendations.length})
                  </span>
                  <span className="text-[10px] text-cyan-300 font-bold">
                    Sorted by AI Match
                  </span>
                </div>

                {filteredRecommendations.map((spot) => (
                  <div 
                    key={spot.id} 
                    className="bg-slate-900/90 rounded-3xl overflow-hidden border border-fuchsia-500/25 shadow-xl transition-all hover:border-cyan-400/60"
                  >
                    <div className="relative h-44 w-full">
                      <img src={spot.image} alt={spot.title} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-black/40" />
                      
                      {/* Match Score Badge */}
                      <div className="absolute top-3 left-3 bg-slate-950/90 backdrop-blur-md border border-fuchsia-400/40 text-fuchsia-300 text-[10px] font-black px-3 py-1 rounded-full flex items-center gap-1 shadow-lg">
                        <Sparkles className="w-3 h-3 text-fuchsia-400 fill-fuchsia-400" /> 
                        {spot.dynamicScore}% Match For You
                      </div>

                      {/* Bookmark Save Button */}
                      <button 
                        onClick={() => toggleSaveSpot(spot.id)}
                        className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md border transition ${
                          savedSpots.includes(spot.id)
                            ? 'bg-pink-500 text-white border-pink-400 shadow-lg'
                            : 'bg-slate-950/70 text-slate-300 border-slate-700 hover:text-white'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${savedSpots.includes(spot.id) ? 'fill-white' : ''}`} />
                      </button>

                      {/* Bottom Image Overlay Info */}
                      <div className="absolute bottom-2.5 left-3 right-3 flex justify-between items-end">
                        <div>
                          <span className="text-[9px] font-bold uppercase tracking-wider text-cyan-300 bg-slate-950/80 px-2.5 py-0.5 rounded-md border border-cyan-500/30">
                            {spot.category}
                          </span>
                        </div>
                        <span className="text-[10px] font-extrabold text-emerald-300 bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                          {spot.crowdLevel}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 space-y-3">
                      <div>
                        <h3 className="font-extrabold text-sm text-white flex items-center justify-between">
                          {spot.title}
                          <span className="text-xs text-amber-300 font-bold flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {spot.rating}
                          </span>
                        </h3>
                      </div>

                      {/* AI Tailored Activity Highlight */}
                      <div className="bg-gradient-to-r from-fuchsia-950/50 to-indigo-950/50 p-3 rounded-2xl border border-fuchsia-500/30 space-y-1">
                        <div className="text-[10px] font-extrabold text-pink-300 uppercase tracking-wider flex items-center gap-1">
                          <Zap className="w-3 h-3 text-pink-400" /> Recommended Activity For You:
                        </div>
                        <p className="text-xs text-slate-100 font-semibold leading-snug">
                          {spot.activitySuggestion}
                        </p>
                      </div>

                      {/* NLP Sentiment Highlight */}
                      <p className="text-[11px] text-slate-300 italic bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
                        "{spot.NLPInsight}"
                      </p>

                      <div className="flex justify-between items-center text-[10px] pt-1">
                        <span className="text-slate-400 font-medium">Est. Time: {spot.estimatedDuration}</span>
                        <button 
                          onClick={() => {
                            setActiveTab('itinerary');
                            triggerToast(`Added ${spot.title} to Itinerary`);
                          }}
                          className="bg-gradient-to-r from-cyan-400 to-fuchsia-500 text-slate-950 font-black px-3.5 py-1.5 rounded-xl hover:scale-105 transition shadow-md"
                        >
                          + Add to Itinerary
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: MULTI-VERSION ITINERARY */}
          {activeTab === 'itinerary' && (
            <div className="space-y-4">
              {/* Filter Bar */}
              <div className="bg-slate-900/80 p-3.5 rounded-3xl border border-indigo-500/30 space-y-2 shadow-xl backdrop-blur-md">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="flex items-center gap-1.5 font-bold text-cyan-300">
                    <Filter className="w-3.5 h-3.5 text-pink-400" /> Sentiment Vibe Filter:
                  </span>
                  <span className="text-fuchsia-400 text-[10px] font-extrabold bg-fuchsia-500/10 px-2 py-0.5 rounded-full border border-fuchsia-500/20">
                    14,200 Reviews Scanned
                  </span>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-0.5 text-[11px] no-scrollbar">
                  {['All', 'Culture', 'Nightlife', 'Food'].map((vibe) => (
                    <button
                      key={vibe}
                      onClick={() => setSelectedVibe(vibe.toLowerCase())}
                      className={`px-3.5 py-1.5 rounded-full transition text-[10px] font-bold ${
                        selectedVibe === vibe.toLowerCase() 
                          ? 'bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white shadow-lg shadow-fuchsia-500/30' 
                          : 'bg-slate-950/80 text-slate-300 border border-slate-800 hover:text-white'
                      }`}
                    >
                      {vibe}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3-Version Mode Selector */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-extrabold text-cyan-300 uppercase tracking-widest pl-1">
                  Generated Itinerary Mode
                </label>
                <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1.5 rounded-2xl border border-slate-800 text-[11px] font-bold shadow-inner">
                  <button
                    onClick={() => setSelectedVersion('classic')}
                    className={`py-2 rounded-xl transition text-center ${
                      selectedVersion === 'classic' 
                        ? 'bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white shadow-md' 
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Classic
                  </button>
                  <button
                    onClick={() => setSelectedVersion('hiddenGems')}
                    className={`py-2 rounded-xl transition text-center ${
                      selectedVersion === 'hiddenGems' 
                        ? 'bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white shadow-md' 
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Hidden Gems
                  </button>
                  <button
                    onClick={() => setSelectedVersion('crowdOptimized')}
                    className={`py-2 rounded-xl transition text-center ${
                      selectedVersion === 'crowdOptimized' 
                        ? 'bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white shadow-md' 
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Low Crowd
                  </button>
                </div>
              </div>

              {/* Cards List */}
              <div className="space-y-3.5">
                {itineraryData[selectedVersion]
                  .filter(spot => selectedVibe === 'all' || spot.vibe === selectedVibe)
                  .map((spot) => (
                    <div key={spot.id} className="bg-slate-900/90 rounded-3xl overflow-hidden border border-fuchsia-500/25 shadow-xl transition-all duration-300 hover:border-cyan-400/60">
                      <div className="relative h-40 w-full">
                        <img src={spot.image} alt={spot.title} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-black/30" />
                        <div className="absolute top-3 left-3 bg-slate-950/90 backdrop-blur-md text-cyan-300 text-[10px] font-extrabold px-3 py-1 rounded-full flex items-center gap-1 border border-cyan-400/30 shadow-lg">
                          <Clock className="w-3 h-3 text-pink-400" /> {spot.time}
                        </div>
                        <div className="absolute top-3 right-3 bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 text-[10px] font-black px-3 py-1 rounded-full flex items-center gap-1 shadow-lg">
                          <Star className="w-3 h-3 fill-slate-950" /> {spot.sentimentScore}% Positive
                        </div>
                      </div>

                      <div className="p-4 space-y-3">
                        <div>
                          <h3 className="font-extrabold text-sm text-white">{spot.title}</h3>
                          <span className="text-[10px] font-extrabold text-pink-400 bg-pink-500/10 border border-pink-500/20 px-2.5 py-0.5 rounded-full inline-block mt-1">
                            {spot.category}
                          </span>
                        </div>

                        {/* NLP Review Sentiment Box */}
                        <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 text-[11px] text-slate-200 font-medium italic">
                          "{spot.reviewHighlights}"
                        </div>

                        {/* Crowd Predictive Badge */}
                        <div className="flex justify-between items-center text-[11px] pt-2 border-t border-slate-800">
                          <span className="text-slate-400 font-medium flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-cyan-400" /> Predicted Foot Traffic:
                          </span>
                          <span className={`font-bold px-3 py-0.5 rounded-full text-[10px] ${
                            spot.predictedCrowd > 70 
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' 
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          }`}>
                            {spot.crowdStatus} ({spot.predictedCrowd}%)
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* TAB 4: PREDICTIVE CROWD FORECAST */}
          {activeTab === 'forecast' && (
            <div className="space-y-4">
              <div className="bg-slate-900/90 p-4 rounded-3xl border border-cyan-500/30 space-y-3.5 shadow-xl backdrop-blur-md">
                <div className="flex items-center gap-2 text-sm font-black text-white">
                  <TrendingUp className="w-4 h-4 text-cyan-400" /> Hourly Foot-Traffic Prediction
                </div>
                <p className="text-xs text-slate-300 font-medium leading-relaxed">
                  Machine learning forecast model calculated from historical venue data, transit density & reservation rates.
                </p>

                {/* Graph Visualization */}
                <div className="space-y-2.5 pt-2">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400 font-medium">Acropolis Landmark (Hourly Load)</span>
                    <span className="text-cyan-300 font-extrabold">Best Window: 16:00 - 18:30</span>
                  </div>
                  
                  {/* Hourly Bars */}
                  <div className="h-40 bg-slate-950 rounded-2xl p-3.5 flex items-end justify-between gap-2 border border-slate-800 shadow-inner">
                    {[
                      { hour: '10:00', load: 40, status: 'low' },
                      { hour: '12:00', load: 85, status: 'high' },
                      { hour: '14:00', load: 95, status: 'high' },
                      { hour: '16:00', load: 30, status: 'low' },
                      { hour: '18:00', load: 20, status: 'low' },
                      { hour: '20:00', load: 60, status: 'med' }
                    ].map((item, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                        <span className="text-[9px] font-bold text-slate-300">{item.load}%</span>
                        <div 
                          style={{ height: `${item.load}%` }} 
                          className={`w-full rounded-t-lg transition-all ${
                            item.status === 'high' ? 'bg-gradient-to-t from-rose-600 to-pink-500 shadow-[0_0_12px_rgba(244,63,94,0.4)]' :
                            item.status === 'med' ? 'bg-gradient-to-t from-indigo-600 to-fuchsia-500' : 'bg-gradient-to-t from-emerald-500 to-cyan-400 shadow-[0_0_12px_rgba(52,211,153,0.4)]'
                          }`}
                        />
                        <span className="text-[9px] font-semibold text-slate-400">{item.hour}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recommendation Callout */}
              <div className="bg-gradient-to-r from-emerald-950/50 via-slate-900 to-indigo-950/40 border border-emerald-500/40 p-4 rounded-3xl flex items-start gap-3 shadow-xl">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <span className="font-extrabold text-emerald-300">Smart Schedule Insight</span>
                  <p className="text-slate-200 text-[11px] leading-relaxed font-medium">
                    Visiting between 16:00 - 18:00 saves an estimated <strong>45 minutes</strong> of queueing and ensures 70% lower congestion.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ADD CROWDSOURCED GEM */}
          {activeTab === 'addSpot' && (
            <div className="bg-slate-900/90 p-4 rounded-3xl border border-pink-500/30 space-y-3.5 shadow-xl backdrop-blur-md">
              <div className="flex items-center gap-2 text-sm font-black text-white">
                <PlusCircle className="w-4 h-4 text-pink-400" /> Contribute a Hidden Gem
              </div>
              <p className="text-xs text-slate-300 font-medium leading-relaxed">
                Share a secret spot. Our NLP Sentiment parser will scan public reviews and index it for matching!
              </p>
              
              <div className="space-y-3 pt-1 text-xs">
                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Spot Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Secret Rooftop Cocktail Corner" 
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-3 text-white placeholder-slate-500 focus:outline-none focus:border-fuchsia-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Category & Vibe Tags</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Quiet Bar, Cozy Cafes, Hidden Nightlife" 
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-3 text-white placeholder-slate-500 focus:outline-none focus:border-fuchsia-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Photo Upload Mockup</label>
                  <div className="border border-dashed border-fuchsia-500/40 bg-slate-950/80 p-5 rounded-2xl flex flex-col items-center justify-center text-slate-400 gap-1.5 cursor-pointer hover:border-cyan-400 transition">
                    <Camera className="w-6 h-6 text-fuchsia-400 animate-bounce" />
                    <span className="text-[11px] font-semibold text-slate-300">Tap to select photos</span>
                  </div>
                </div>
                <button 
                  onClick={() => triggerToast("Submitted for NLP Sentiment Verification!")}
                  className="w-full bg-gradient-to-r from-fuchsia-500 via-pink-500 to-indigo-600 hover:from-fuchsia-400 hover:to-indigo-500 text-white py-3 rounded-2xl font-black transition shadow-lg shadow-fuchsia-500/30 text-xs uppercase tracking-wider mt-2"
                >
                  Submit for Sentiment Analysis
                </button>
              </div>
            </div>
          )}

          {/* TAB 6: PROFILE & SETTINGS */}
          {activeTab === 'profile' && (
            <div className="space-y-4">
              {/* User Avatar Card */}
              <div className="bg-slate-900/90 p-4 rounded-3xl border border-fuchsia-500/30 flex items-center justify-between shadow-xl backdrop-blur-md">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 p-0.5 rounded-full bg-gradient-to-tr from-cyan-400 via-fuchsia-500 to-pink-500 shadow-lg shadow-fuchsia-500/30">
                    <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center text-white font-black text-base">
                      AM
                    </div>
                  </div>
                  <div>
                    <h2 className="font-extrabold text-sm text-white">Alex Miller</h2>
                    <p className="text-xs text-cyan-300 font-semibold">Traveler Level 4 • 6 Gems Shared</p>
                  </div>
                </div>
              </div>

              {/* Travel Preferences Summary */}
              <div className="bg-slate-900/90 p-4 rounded-3xl border border-indigo-500/30 space-y-2.5 shadow-xl">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-black text-cyan-300 uppercase tracking-widest">Active Interest Tags</h3>
                  <button 
                    onClick={() => setActiveTab('recommendations')} 
                    className="text-[10px] text-pink-400 font-bold hover:underline flex items-center gap-0.5"
                  >
                    Edit Tags <Sliders className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 text-xs pt-1">
                  {userInterests.map((interest, i) => (
                    <span key={i} className="bg-fuchsia-500/15 border border-fuchsia-500/30 text-fuchsia-300 px-3 py-1 rounded-full text-[10px] font-bold flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5 text-pink-400" /> {interest}
                    </span>
                  ))}
                </div>
              </div>

              {/* App Settings List */}
              <div className="bg-slate-900/90 rounded-3xl border border-slate-800 divide-y divide-slate-800/80 shadow-xl overflow-hidden text-xs font-medium">
                <div className="p-3.5 flex justify-between items-center">
                  <span className="flex items-center gap-2 text-slate-200">
                    <Bell className="w-4 h-4 text-cyan-400" /> Push Notifications
                  </span>
                  <button 
                    onClick={() => toggleSetting('notifications')}
                    className={`w-9 h-5 rounded-full transition p-0.5 flex items-center ${settings.notifications ? 'bg-gradient-to-r from-fuchsia-500 to-indigo-600 justify-end' : 'bg-slate-800 justify-start'}`}
                  >
                    <div className="w-4 h-4 rounded-full bg-white shadow-md" />
                  </button>
                </div>

                <div className="p-3.5 flex justify-between items-center">
                  <span className="flex items-center gap-2 text-slate-200">
                    <Users className="w-4 h-4 text-pink-400" /> Real-time Crowd Alerts
                  </span>
                  <button 
                    onClick={() => toggleSetting('crowdAlerts')}
                    className={`w-9 h-5 rounded-full transition p-0.5 flex items-center ${settings.crowdAlerts ? 'bg-gradient-to-r from-fuchsia-500 to-indigo-600 justify-end' : 'bg-slate-800 justify-start'}`}
                  >
                    <div className="w-4 h-4 rounded-full bg-white shadow-md" />
                  </button>
                </div>

                <div className="p-3.5 flex justify-between items-center">
                  <span className="flex items-center gap-2 text-slate-200">
                    <MapPin className="w-4 h-4 text-emerald-400" /> Location Services
                  </span>
                  <button 
                    onClick={() => toggleSetting('locationServices')}
                    className={`w-9 h-5 rounded-full transition p-0.5 flex items-center ${settings.locationServices ? 'bg-gradient-to-r from-fuchsia-500 to-indigo-600 justify-end' : 'bg-slate-800 justify-start'}`}
                  >
                    <div className="w-4 h-4 rounded-full bg-white shadow-md" />
                  </button>
                </div>

                <div className="p-3.5 flex justify-between items-center">
                  <span className="flex items-center gap-2 text-slate-200">
                    <Globe className="w-4 h-4 text-cyan-400" /> Preferred Currency
                  </span>
                  <span className="text-cyan-300 font-bold">{settings.currency}</span>
                </div>
              </div>
            </div>
          )}

        </main>

        {/* Bottom Navigation Bar */}
        <nav className="absolute bottom-0 inset-x-0 bg-slate-950/95 backdrop-blur-xl border-t border-fuchsia-500/20 p-2 flex justify-around items-center z-30 shadow-2xl">
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex flex-col items-center gap-1 text-[9px] font-bold transition px-2 py-1 ${
              activeTab === 'chat' ? 'text-fuchsia-400 font-extrabold scale-110' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MessageSquare className="w-4 h-4" /> AI Chat
          </button>

          <button
            onClick={() => setActiveTab('recommendations')}
            className={`flex flex-col items-center gap-1 text-[9px] font-bold transition px-2 py-1 ${
              activeTab === 'recommendations' ? 'text-fuchsia-400 font-extrabold scale-110' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Flame className="w-4 h-4" /> For You
          </button>
          
          <button
            onClick={() => setActiveTab('itinerary')}
            className={`flex flex-col items-center gap-1 text-[9px] font-bold transition px-2 py-1 ${
              activeTab === 'itinerary' ? 'text-fuchsia-400 font-extrabold scale-110' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Compass className="w-4 h-4" /> Itinerary
          </button>

          <button
            onClick={() => setActiveTab('forecast')}
            className={`flex flex-col items-center gap-1 text-[9px] font-bold transition px-2 py-1 ${
              activeTab === 'forecast' ? 'text-fuchsia-400 font-extrabold scale-110' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <TrendingUp className="w-4 h-4" /> Crowds
          </button>

          <button
            onClick={() => setActiveTab('addSpot')}
            className={`flex flex-col items-center gap-1 text-[9px] font-bold transition px-2 py-1 ${
              activeTab === 'addSpot' ? 'text-fuchsia-400 font-extrabold scale-110' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <PlusCircle className="w-4 h-4" /> Add Gem
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`flex flex-col items-center gap-1 text-[9px] font-bold transition px-2 py-1 ${
              activeTab === 'profile' ? 'text-fuchsia-400 font-extrabold scale-110' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-4 h-4" /> Profile
          </button>
        </nav>
      </div>
    </div>
  );
}