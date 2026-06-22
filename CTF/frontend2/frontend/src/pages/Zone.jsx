import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import ChallengeCard from '../components/ChallengeCard';
import { useAuth } from '../context/AuthContext';

const ZONE_META = {
  crypto:    { label:'Cryptography',    emoji:'🔐', accent:'text-purple-400', border:'border-purple-500/40', bar:'bg-purple-500'  },
  web:       { label:'Web Exploitation', emoji:'🌐', accent:'text-cyan-400',   border:'border-cyan-500/40',   bar:'bg-cyan-500'    },
  forensics: { label:'Forensics',        emoji:'🔍', accent:'text-orange-400', border:'border-orange-500/40', bar:'bg-orange-500'  },
  database:  { label:'Database',         emoji:'🗄️', accent:'text-green-400',  border:'border-green-500/40',  bar:'bg-green-500'   },
};

// Timer hook — inline so no extra file needed
function useTimer(active) {
  const [seconds, setSeconds] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    if (active) {
      setSeconds(0);
      ref.current = setInterval(() => setSeconds(s => s + 1), 1000);
    } else {
      clearInterval(ref.current);
    }
    return () => clearInterval(ref.current);
  }, [active]);

  const format = (s) => {
    const m = Math.floor(s / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  };

  return { seconds, formatted: format(seconds) };
}

export default function Zone() {
  const { zone }         = useParams();
  const { player, sync } = useAuth() || {};

  const [challenges,  setChallenges]  = useState([]);
  const [solvedIds,   setSolvedIds]   = useState(new Set());
  const [activeIdx,   setActiveIdx]   = useState(0);
  const [loading,     setLoading]     = useState(true);
  const [solveTimes,  setSolveTimes]  = useState({});

  const meta         = ZONE_META[zone] || ZONE_META.crypto;
  const activeChallenge = challenges[activeIdx];
  const isSolved     = activeChallenge ? solvedIds.has(activeChallenge.id) : false;

  // Timer — runs when challenge is active and not yet solved
  const { seconds, formatted: timerFormatted } = useTimer(
    !!activeChallenge && !isSolved
  );

  // Color based on time
  const timerColor = seconds < 120 ? 'text-green-400'
    : seconds < 300 ? 'text-yellow-400'
    : 'text-red-400';

  useEffect(() => {
    loadData();
  }, [zone]);

  const loadData = async () => {
    setLoading(true);
    try {
      const cRes = await api.get(`/challenges?zone=${zone}`);
      setChallenges(cRes.data || []);
    } catch (e) {
      console.error('Failed to load challenges:', e.message);
      setChallenges([]);
    }
    try {
      const sRes = await api.get('/challenges/solved');
      setSolvedIds(new Set((sRes.data || []).map(c => c.id)));
    } catch {
      setSolvedIds(new Set());
    }
    setLoading(false);
  };

  const handleSolved = async () => {
    // Save solve time
    if (activeChallenge && seconds > 0) {
      try {
        await api.post(`/challenges/${activeChallenge.id}/time`, { seconds });
        setSolveTimes(prev => ({ ...prev, [activeChallenge.id]: seconds }));
      } catch { /* ignore */ }
    }

    await loadData();
    if (sync) sync();

    // Auto-move to next unsolved
    setTimeout(() => {
      const nextIdx = challenges.findIndex(
        (c, i) => i > activeIdx && !solvedIds.has(c.id)
      );
      if (nextIdx !== -1) setActiveIdx(nextIdx);
    }, 300);
  };

  const totalSolved = challenges.filter(c => solvedIds.has(c.id)).length;
  const pct         = challenges.length > 0
    ? Math.round((totalSolved / challenges.length) * 100)
    : 0;

  const formatTime = (s) => {
    if (!s) return null;
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">

      {/* ── Header ─────────────────────────────────────────── */}
      <div className="border-b border-gray-800 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="w-9 h-9 bg-gray-800 hover:bg-gray-700 rounded-xl flex items-center justify-center text-gray-400 hover:text-white transition"
            >
              ←
            </Link>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-gray-800 rounded-xl flex items-center justify-center text-2xl">
                {meta.emoji}
              </div>
              <div>
                <h1 className={`font-bold text-xl tracking-widest uppercase ${meta.accent}`}>
                  {meta.label}
                </h1>
                <p className="text-gray-500 text-xs">
                  {totalSolved}/{challenges.length} solved
                </p>
              </div>
            </div>
          </div>

          {/* Token HUD */}
          <div className="flex items-center gap-2 bg-gray-900 border border-gray-700 rounded-xl px-4 py-2">
            <span className="text-xl">🪙</span>
            <div>
              <p className="text-gray-500 text-xs uppercase tracking-widest leading-none">Tokens</p>
              <p className="text-cyan-400 font-bold text-lg leading-tight">
                {player?.tokens ?? 0}
              </p>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        {challenges.length > 0 && (
          <div className="max-w-5xl mx-auto mt-3 flex items-center gap-3">
            <div className="flex-1 bg-gray-800 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-500 ${meta.bar}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-gray-500 text-xs">{pct}%</span>
          </div>
        )}
      </div>

      {/* ── Content ────────────────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-6 py-6">

        {loading ? (
          <div className="flex items-center justify-center py-24 gap-3">
            <div className="w-6 h-6 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
            <span className="text-gray-400">Loading challenges...</span>
          </div>
        ) : challenges.length === 0 ? (
          <div className="text-center py-24 space-y-4">
            <p className="text-5xl">🔒</p>
            <p className="text-gray-400 text-lg">No challenges in this zone yet.</p>
            <Link to="/" className="text-purple-400 hover:text-purple-300 text-sm">
              ← Back to Dashboard
            </Link>
          </div>
        ) : (
          <div className="space-y-6">

            {/* ── Challenge tabs ─────────────────────────── */}
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {challenges.map((c, i) => {
                const done     = solvedIds.has(c.id);
                const isActive = i === activeIdx;
                const solveTime= solveTimes[c.id];
                return (
                  <button
                    key={c.id}
                    onClick={() => setActiveIdx(i)}
                    className={`flex-shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold tracking-wider uppercase transition-all border ${
                      isActive
                        ? `${meta.border} bg-gray-800 ${meta.accent}`
                        : done
                          ? 'border-green-600/30 bg-green-900/10 text-green-400'
                          : 'border-gray-700 bg-gray-900 text-gray-500 hover:text-gray-300 hover:bg-gray-800'
                    }`}
                  >
                    <span>{done ? '✅' : `${i + 1}`}</span>
                    <span className="hidden sm:inline">{c.title}</span>
                    {done && solveTime && (
                      <span className="text-gray-500 font-normal normal-case">
                        {formatTime(solveTime)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* ── Timer + active challenge ───────────────── */}
            {activeChallenge && (
              <div className="max-w-2xl mx-auto space-y-3">

                {/* Timer bar */}
                <div className="flex items-center justify-between px-1">
                  <p className="text-gray-600 text-xs uppercase tracking-wider">
                    {isSolved ? 'Challenge complete' : 'Time on this challenge'}
                  </p>
                  <div className={`flex items-center gap-2 bg-gray-900 border border-gray-800 rounded-xl px-3 py-1.5 ${
                    isSolved ? 'border-green-600/30' : ''
                  }`}>
                    <span className={`text-sm ${isSolved ? '' : 'animate-pulse'}`}>
                      {isSolved ? '✅' : '🔴'}
                    </span>
                    <span className={`font-mono text-sm font-bold ${
                      isSolved ? 'text-green-400' : timerColor
                    }`}>
                      {isSolved
                        ? formatTime(solveTimes[activeChallenge.id]) || timerFormatted
                        : timerFormatted
                      }
                    </span>
                    {!isSolved && seconds > 180 && (
                      <span className="text-gray-600 text-xs hidden sm:block">
                        Consider a hint 💡
                      </span>
                    )}
                  </div>
                </div>

                {/* Challenge card */}
                <ChallengeCard
                  key={activeChallenge.id}
                  challenge={activeChallenge}
                  solvedIds={solvedIds}
                  onSolved={handleSolved}
                />
              </div>
            )}

            {/* ── All challenges overview ────────────────── */}
            <div>
              <p className="text-gray-600 text-xs uppercase tracking-wider mb-3">
                All Challenges in this Zone
              </p>
              <div className="grid grid-cols-3 gap-3">
                {challenges.map((c, i) => {
                  const done     = solvedIds.has(c.id);
                  const isActive = i === activeIdx;
                  const solveTime= solveTimes[c.id];
                  const DIFF     = { 1:'Easy', 2:'Medium', 3:'Hard' };
                  const DIFF_COL = { 1:'text-green-400', 2:'text-yellow-400', 3:'text-red-400' };

                  return (
                    <button
                      key={c.id}
                      onClick={() => setActiveIdx(i)}
                      className={`text-left p-4 rounded-xl border transition-all ${
                        isActive
                          ? `${meta.border} bg-gray-800 scale-105`
                          : done
                            ? 'border-green-600/20 bg-green-900/5 hover:bg-green-900/10'
                            : 'border-gray-800 bg-gray-900 hover:bg-gray-800'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className={`text-xs font-bold uppercase ${
                          done ? 'text-green-400' : DIFF_COL[c.difficulty]
                        }`}>
                          {done ? '✅ Solved' : DIFF[c.difficulty]}
                        </span>
                        <span className="text-gray-600 text-xs">{c.base_points}pts</span>
                      </div>
                      <p className="text-white text-sm font-semibold leading-tight truncate">
                        {c.title}
                      </p>
                      <p className="text-gray-500 text-xs mt-1 truncate">{c.description}</p>
                      {done && solveTime && (
                        <p className="text-green-600 text-xs mt-1">
                          ⏱ Solved in {formatTime(solveTime)}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}