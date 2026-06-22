import { useEffect, useState } from 'react';
import api from '../api/axios';

const ZONE_COLORS = {
  crypto:    'text-purple-400 border-purple-500/30 bg-purple-900/10',
  web:       'text-cyan-400   border-cyan-500/30   bg-cyan-900/10',
  forensics: 'text-orange-400 border-orange-500/30 bg-orange-900/10',
  database:  'text-green-400  border-green-500/30  bg-green-900/10',
};

function formatTime(seconds) {
  if (!seconds) return '—';
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

export default function ZoneStats() {
  const [stats,   setStats]   = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/challenges/zone-stats')
      .then(r => setStats(r.data || []))
      .catch(() => setStats([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="animate-pulse h-24 bg-gray-800 rounded-2xl" />
  );

  if (!stats.length) return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 text-center">
      <p className="text-gray-500 text-sm">Solve challenges to see zone statistics</p>
    </div>
  );

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4">
      <h3 className="text-white font-bold text-sm tracking-widest uppercase">
        📊 Zone Performance
      </h3>
      <div className="grid grid-cols-2 gap-3">
        {stats.map(s => {
          const colorClass = ZONE_COLORS[s.zone] || ZONE_COLORS.crypto;
          return (
            <div key={s.zone} className={`border rounded-xl p-4 ${colorClass}`}>
              <p className="font-bold text-sm uppercase tracking-wider capitalize mb-3">
                {s.zone}
              </p>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Solved</span>
                  <span className="font-bold text-white">{s.total_solved}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Fails</span>
                  <span className="font-bold text-red-400">{s.total_fails}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Success rate</span>
                  <span className="font-bold">{s.success_rate ?? 0}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Avg time</span>
                  <span className="font-bold text-white">
                    {formatTime(s.avg_time_seconds)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Best time</span>
                  <span className="font-bold text-green-400">
                    {formatTime(s.best_time_seconds)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}