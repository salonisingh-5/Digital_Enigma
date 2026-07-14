import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import AIChatPanel from '../components/AIChatPanel';
import DailyBonus  from '../components/DailyBonus';

const ZONES = [
  {
    id:     'crypto',
    label:  'Cryptography',
    emoji:  '🔐',
    desc:   'Decode the secrets hidden in plain sight.',
    color:  'border-purple-500/40 hover:border-purple-400',
    accent: 'text-purple-400',
    bar:    'bg-purple-500',
  },
  {
    id:     'web',
    label:  'Web Exploitation',
    emoji:  '🌐',
    desc:   'Find vulnerabilities. Exploit the web.',
    color:  'border-cyan-500/40 hover:border-cyan-400',
    accent: 'text-cyan-400',
    bar:    'bg-cyan-500',
  },
  {
    id:     'forensics',
    label:  'Forensics',
    emoji:  '🔍',
    desc:   'Analyze the evidence. Uncover the truth.',
    color:  'border-orange-500/40 hover:border-orange-400',
    accent: 'text-orange-400',
    bar:    'bg-orange-500',
  },
  {
    id:     'database',
    label:  'Database',
    emoji:  '🗄️',
    desc:   'Query. Inject. Extract. Take control.',
    color:  'border-green-500/40 hover:border-green-400',
    accent: 'text-green-400',
    bar:    'bg-green-500',
  },
];

const ZONE_IDS = {
  crypto:    [1, 2, 3],
  web:       [4, 5, 6],
  forensics: [7, 8, 9],
  database:  [10, 11, 12],
};

export default function Dashboard() {
  const { player, logout, sync } = useAuth();
  const navigate = useNavigate();

  const [leaders,   setLeaders]   = useState([]);
  const [solvedIds, setSolvedIds] = useState(new Set());
  const [activity,  setActivity]  = useState([
    'Welcome to The Digital Enigma!',
    'Start by choosing a challenge zone.',
  ]);

  useEffect(() => {
    fetchLeaderboard();
    fetchSolved();

    const interval = setInterval(() => {
      fetchLeaderboard();
      if (player) sync();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const r = await api.get('/leaderboard');
      setLeaders(r.data || []);
    } catch {
      // ignore — backend may not be ready
    }
  };

  const fetchSolved = async () => {
    try {
      const r = await api.get('/challenges/solved');
      setSolvedIds(new Set((r.data || []).map(c => c.id)));
    } catch {
      setSolvedIds(new Set());
    }
  };

  const getSolvedCount = (zoneId) => {
    const ids = ZONE_IDS[zoneId] || [];
    return ids.filter(id => solvedIds.has(id)).length;
  };

  const totalSolved  = solvedIds.size;
  const medalColors  = ['text-yellow-400', 'text-gray-300', 'text-orange-400'];
  const rank         = leaders.findIndex(l => l.username === player?.username) + 1;

  return (
    <div className="min-h-screen bg-gray-950 flex">

      {/* ── SIDEBAR ──────────────────────────────────────────────────────── */}
      <div className="w-48 bg-gray-900 border-r border-gray-800 flex flex-col py-6 px-4 fixed h-full z-10">

        {/* Logo */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center text-sm">
              🏁
            </div>
            <div>
              <p className="text-purple-400 font-bold text-xs tracking-widest uppercase leading-tight">
                The Digital
              </p>
              <p className="text-purple-400 font-bold text-xs tracking-widest uppercase leading-tight">
                Enigma
              </p>
            </div>
          </div>
          <p className="text-gray-600 text-xs tracking-widest uppercase ml-10">CTF Platform</p>
        </div>

        {/* Nav links */}
        <nav className="space-y-1 flex-1">
          {[
            { label: 'Dashboard',   to: '/'         },
            { label: 'Profile',     to: '/profile'  },
            { label: 'AI Zone',     to: '/ai-challenges' },
          ].map((item, idx) => (
            <Link
              key={item.label}
              to={item.to}
              className={
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ' +
                (idx === 0
                  ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30'
                  : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800')
              }
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current flex-shrink-0" />
              <span className="tracking-wider uppercase text-xs font-medium">{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* Logout */}
        <button
          onClick={logout}
          className="flex items-center gap-2 px-3 py-2 text-gray-600 hover:text-red-400 text-xs tracking-wider uppercase transition mt-4"
        >
          <span>↩</span>
          <span>Logout</span>
        </button>
      </div>

      {/* ── MAIN CONTENT ─────────────────────────────────────────────────── */}
      <div className="ml-48 flex-1 p-6 space-y-6 min-h-screen">

        {/* Top bar */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-white font-bold text-2xl tracking-wider uppercase">
              Choose Your Zone
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Solve challenges. Earn tokens. Be the ultimate hacker!
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-gray-400 text-xs tracking-widest uppercase">Welcome,</p>
              <p className="text-white font-bold">{player?.username ?? '---'}</p>
            </div>
            <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
              {(player?.username ?? '?')[0].toUpperCase()}
            </div>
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
        </div>

        {/* ── ZONE CARDS ───────────────────────────────────────────────── */}
        <div className="grid grid-cols-3 gap-4">

          {/* Regular zones */}
          {ZONES.map(zone => {
            const solved = getSolvedCount(zone.id);
            const pct    = Math.round((solved / 3) * 100);

            return (
              <div
                key={zone.id}
                onClick={() => navigate('/zone/' + zone.id)}
                className={'bg-gray-900 border ' + zone.color + ' rounded-2xl p-6 flex flex-col items-center gap-3 transition-all hover:scale-105 hover:bg-gray-800 cursor-pointer group'}
              >
                <div className={'w-16 h-16 rounded-full border-2 ' + zone.color + ' flex items-center justify-center text-3xl group-hover:scale-110 transition-transform'}>
                  {zone.emoji}
                </div>
                <h3 className={'font-bold text-sm tracking-widest uppercase ' + zone.accent}>
                  {zone.label}
                </h3>
                <p className="text-gray-500 text-xs text-center leading-relaxed">
                  {zone.desc}
                </p>
                <div className="w-full space-y-1">
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>3 Challenges</span>
                    {solved > 0 && (
                      <span className={zone.accent}>{solved}/3 solved</span>
                    )}
                  </div>
                  <div className="w-full bg-gray-800 rounded-full h-1">
                    <div
                      className={'h-1 rounded-full transition-all ' + zone.bar}
                      style={{ width: pct + '%' }}
                    />
                  </div>
                </div>
                <button className={'w-full border ' + zone.color + ' rounded-lg py-2 text-xs tracking-widest uppercase font-bold ' + zone.accent + ' hover:bg-gray-700 transition'}>
                  Enter Zone
                </button>
              </div>
            );
          })}

          {/* AI Zone card */}
          <div
            onClick={() => navigate('/ai-challenges')}
            className="bg-gray-900 border border-purple-500/40 hover:border-purple-400 rounded-2xl p-6 flex flex-col items-center gap-3 transition-all hover:scale-105 hover:bg-gray-800 cursor-pointer group"
          >
            <div className="w-16 h-16 rounded-full border-2 border-purple-500/40 flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">
              🤖
            </div>
            <h3 className="font-bold text-sm tracking-widest uppercase text-purple-400">
              AI Zone
            </h3>
            <p className="text-gray-500 text-xs text-center leading-relaxed">
              Fresh challenges generated by Gemini AI weekly
            </p>
            <div className="w-full space-y-1">
              <div className="flex justify-between text-xs text-gray-500">
                <span>Dynamic</span>
                <span className="text-purple-400">AI Generated</span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-1">
                <div className="h-1 rounded-full bg-purple-500" style={{ width: '100%' }} />
              </div>
            </div>
            <button className="w-full border border-purple-500/40 rounded-lg py-2 text-xs tracking-widest uppercase font-bold text-purple-400 hover:bg-gray-700 transition">
              Enter Zone
            </button>
          </div>

        </div>

        {/* ── BOTTOM ROW ───────────────────────────────────────────────── */}
        <div className="grid grid-cols-3 gap-4">

          {/* AI Chat Panel */}
          <div className="col-span-1">
            <AIChatPanel />
          </div>

          {/* Stats + Daily Bonus */}
          <div className="space-y-4">
            <DailyBonus />

            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4">
              <h3 className="text-white font-bold text-sm tracking-widest uppercase">
                Your Stats
              </h3>
              <div className="space-y-3">
                {[
                  { label: 'Total Score',        value: (player?.total_score ?? 0) + ' pts', color: 'text-green-400'  },
                  { label: 'Tokens',             value: (player?.tokens ?? 0) + ' 🪙',       color: 'text-cyan-400'   },
                  { label: 'Challenges Solved',  value: totalSolved + ' / 12',               color: 'text-purple-400' },
                  { label: 'Rank',               value: rank > 0 ? '#' + rank : 'Unranked',  color: 'text-yellow-400' },
                ].map(stat => (
                  <div key={stat.label} className="flex justify-between items-center">
                    <span className="text-gray-500 text-xs uppercase tracking-wider">
                      {stat.label}
                    </span>
                    <span className={'font-bold text-sm ' + stat.color}>
                      {stat.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-white font-bold text-sm tracking-widest uppercase">
              Recent Activity
            </h3>
            <div className="space-y-2 overflow-y-auto max-h-56">
              {activity.length === 0 ? (
                <p className="text-gray-600 text-xs">No activity yet. Start solving!</p>
              ) : (
                [...activity].reverse().slice(0, 8).map((act, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-purple-500 mt-1.5 flex-shrink-0" />
                    <p className="text-gray-400 text-xs leading-relaxed">{act}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* ── LEADERBOARD STRIP ────────────────────────────────────────── */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-white font-bold text-sm tracking-widest uppercase">
              Leaderboard
            </h3>
            <Link
              to="/profile"
              className="text-purple-400 text-xs tracking-wider uppercase hover:text-purple-300 border border-purple-500/30 rounded-lg px-3 py-1 transition"
            >
              View Profile →
            </Link>
          </div>

          {leaders.length === 0 ? (
            <p className="text-gray-600 text-sm text-center py-4">
              No scores yet — be the first to solve a challenge!
            </p>
          ) : (
            <div className="grid grid-cols-4 gap-3">
              {leaders.slice(0, 8).map((p, i) => (
                <div
                  key={i}
                  className={
                    'flex items-center gap-3 bg-gray-800/50 rounded-xl px-3 py-2 ' +
                    (p.username === player?.username ? 'border border-purple-500/40 bg-purple-900/10' : '')
                  }
                >
                  <span className={'font-bold text-sm w-5 flex-shrink-0 ' + (medalColors[i] || 'text-gray-600')}>
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-xs font-medium truncate">{p.username}</p>
                    <p className="text-gray-500 text-xs">{p.total_score ?? 0} pts</p>
                  </div>
                  {p.username === player?.username && (
                    <span className="text-purple-400 text-xs flex-shrink-0">you</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}