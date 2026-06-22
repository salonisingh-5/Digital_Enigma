import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import ZoneStats from '../components/ZoneStats';
{/* Zone Performance Stats */}
<ZoneStats />

const ZONES = [
  { id:'crypto',    label:'Cryptography', emoji:'🔐', ids:[1,2,3]    },
  { id:'web',       label:'Web Exploit',  emoji:'🌐', ids:[4,5,6]    },
  { id:'forensics', label:'Forensics',    emoji:'🔍', ids:[7,8,9]    },
  { id:'database',  label:'Database',     emoji:'🗄️', ids:[10,11,12] },
];

export default function Profile() {
  const { player, logout } = useAuth();
  const [summary,   setSummary]   = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [solvedIds, setSolvedIds] = useState(new Set());
  const [history,   setHistory]   = useState([]);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    // Load solved challenges
    try {
      const r = await api.get('/challenges/solved');
      setSolvedIds(new Set((r.data || []).map(c => c.id)));
    } catch {
      setSolvedIds(new Set());
    }

    // Load token history
    try {
      const r = await api.get('/tokens/history');
      setHistory(r.data || []);
    } catch {
      setHistory([]);
    }
  };

  const getAISummary = async () => {
    setAiLoading(true);
    setSummary('');
    try {
      const r = await api.get('/ai/summary');
      setSummary(r.data?.summary || 'No summary available.');
    } catch {
      setSummary(
        `${player?.username} is making progress on the CTF platform! ` +
        `Keep solving challenges to improve your rank. ` +
        `Try exploring different zones to build well-rounded skills.`
      );
    } finally {
      setAiLoading(false);
    }
  };

  // Safe fallback if player is null
  if (!player) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-gray-400">Not logged in.</p>
          <Link to="/login" className="text-purple-400 hover:text-purple-300">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  const totalSolved = solvedIds.size;
  const successRate = totalSolved > 0
    ? Math.round((totalSolved / 12) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-gray-950 text-white">

      {/* Navbar */}
      <div className="border-b border-gray-800 px-6 py-4 flex justify-between items-center">
        <Link to="/" className="text-purple-400 font-bold tracking-widest uppercase text-sm hover:text-purple-300">
          ← Dashboard
        </Link>
        <h1 className="text-white font-bold tracking-widest uppercase">Profile</h1>
        <button
          onClick={logout}
          className="text-red-400 hover:text-red-300 text-sm transition"
        >
          Logout
        </button>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">

        {/* Profile Header */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 flex items-center gap-5">
          <div className="w-20 h-20 rounded-2xl bg-purple-600 flex items-center justify-center text-4xl font-bold flex-shrink-0">
            {player.username?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-white">{player.username}</h2>
            <p className="text-gray-500 text-sm tracking-wider uppercase mt-1">CTF Hacker</p>
            <p className="text-gray-600 text-xs mt-1">
              {totalSolved}/12 challenges solved · {successRate}% completion
            </p>
          </div>
          <div className="text-right">
            <p className="text-cyan-400 font-bold text-2xl">🪙 {player.tokens ?? 0}</p>
            <p className="text-gray-500 text-xs uppercase tracking-wider">tokens</p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label:'Total Score',   value:`${player.total_score ?? 0} pts`, color:'text-green-400',  border:'border-green-600/20'  },
            { label:'Challenges',    value:`${totalSolved} / 12`,            color:'text-purple-400', border:'border-purple-600/20' },
            { label:'Tokens',        value:`${player.tokens ?? 0} 🪙`,       color:'text-cyan-400',   border:'border-cyan-600/20'   },
          ].map(s => (
            <div key={s.label} className={`bg-gray-900 border ${s.border} rounded-2xl p-5 text-center`}>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-gray-500 text-xs uppercase tracking-wider mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Zone Progress */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-white font-bold tracking-wider uppercase text-sm">
            Zone Progress
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {ZONES.map(zone => {
              const solved = zone.ids.filter(id => solvedIds.has(id)).length;
              const pct    = Math.round((solved / 3) * 100);
              return (
                <Link
                  key={zone.id}
                  to={`/zone/${zone.id}`}
                  className="flex items-center gap-3 bg-gray-800 hover:bg-gray-700 rounded-xl p-4 transition"
                >
                  <span className="text-2xl">{zone.emoji}</span>
                  <div className="flex-1">
                    <p className="text-white text-sm font-semibold">{zone.label}</p>
                    <div className="w-full bg-gray-700 rounded-full h-1.5 mt-1">
                      <div
                        className="bg-purple-500 h-1.5 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-gray-400 text-xs font-bold">{solved}/3</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* AI Performance Summary */}
        <div className="bg-gray-900 border border-purple-600/20 rounded-2xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-purple-400 font-bold tracking-wider uppercase text-sm">
              ✨ AI Performance Summary
            </h2>
            <button
              onClick={getAISummary}
              disabled={aiLoading}
              className="bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white text-xs font-bold tracking-wider uppercase rounded-xl px-4 py-2 transition"
            >
              {aiLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Analyzing...
                </span>
              ) : 'Generate'}
            </button>
          </div>

          {summary ? (
            <div className="bg-purple-900/20 border border-purple-600/20 rounded-xl p-4">
              <p className="text-gray-200 text-sm leading-relaxed">{summary}</p>
            </div>
          ) : (
            <p className="text-gray-600 text-sm">
              Click Generate for a personalized AI analysis of your performance.
            </p>
          )}
        </div>

        {/* Token History */}
        {history.length > 0 && (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-3">
            <h2 className="text-white font-bold tracking-wider uppercase text-sm">
              Token History
            </h2>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {history.map((t, i) => (
                <div key={i} className="flex justify-between items-center py-1 border-b border-gray-800">
                  <span className="text-gray-400 text-xs">{t.reason}</span>
                  <span className={`text-xs font-bold ${t.amount > 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {t.amount > 0 ? '+' : ''}{t.amount} 🪙
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}