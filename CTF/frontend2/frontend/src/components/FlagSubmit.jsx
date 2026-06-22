import { useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function FlagSubmit({ challenge, onSolved, onClose }) {
  const auth  = useAuth() || {};
  const sync  = auth.sync || (() => Promise.resolve());

  const [flag,    setFlag]    = useState('');
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(false);

  if (!challenge) return null;

  const submit = async () => {
    const trimmed = flag.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setResult(null);

    try {
      const res = await api.post(
        `/challenges/${challenge.id}/submit`,
        { flag: trimmed }
      );
      const data = res.data;
      setResult(data);
if (data.success) {
  // Update tokens immediately from response
  if (typeof data.newTokenBalance === 'number') {
    auth.updateTokens?.(data.newTokenBalance);
  }
  // Also update score if available
  if (typeof data.newScore === 'number') {
    auth.setPlayer?.(prev => prev ? {
      ...prev,
      total_score: data.newScore,
      tokens: data.newTokenBalance ?? prev.tokens
    } : prev);
  }
  // Sync from server as backup
  try { await sync(); } catch { /* ignore */ }

  setTimeout(() => {
    onSolved?.();
    onClose?.();
  }, 1500);
}
      
    } catch (e) {
      const msg = e.response?.data?.error
        || e.response?.data?.message
        || e.message
        || 'Submission failed. Is backend running?';
      setResult({ success: false, message: msg });
      console.error('Submit error:', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={e => { if (e.target === e.currentTarget && !loading) onClose(); }}
    >
      <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md shadow-2xl">

        {/* Header */}
        <div className="flex justify-between items-start p-5 border-b border-gray-800">
          <div>
            <h2 className="text-white font-bold text-lg flex items-center gap-2">
              🚩 Submit Flag
            </h2>
            <p className="text-gray-400 text-sm mt-0.5 font-medium">
              {challenge.title}
            </p>
            <p className="text-gray-600 text-xs mt-0.5 capitalize">
              {challenge.zone} · {challenge.base_points} pts
            </p>
          </div>
          {!loading && (
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-white text-2xl leading-none transition"
            >
              ✕
            </button>
          )}
        </div>

        <div className="p-5 space-y-4">

          {/* Challenge reminder */}
          <div className="bg-gray-800 rounded-xl p-3 border border-gray-700">
            <p className="text-gray-500 text-xs uppercase tracking-wider mb-1">Challenge</p>
            <p className="text-gray-200 text-sm leading-relaxed">
              {challenge.description}
            </p>
          </div>

          {/* Flag format hint */}
          <p className="text-gray-600 text-xs">
            Format:{' '}
            <span className="font-mono text-gray-400 bg-gray-800 px-2 py-0.5 rounded">
              CTF&#123;flag_here&#125;
            </span>
          </p>

          {/* Input */}
          <input
            value={flag}
            onChange={e => setFlag(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !loading && submit()}
            placeholder="CTF{your_answer_here}"
            autoFocus
            spellCheck={false}
            autoComplete="off"
            disabled={loading || result?.success}
            className="w-full bg-gray-800 text-white rounded-xl border border-gray-700 focus:border-green-500 px-4 py-3 font-mono text-sm focus:outline-none transition disabled:opacity-60"
          />

          {/* Result message */}
          {result && (
            <div className={`flex items-start gap-3 p-4 rounded-xl border ${
              result.success
                ? 'bg-green-900/20 border-green-600/40'
                : 'bg-red-900/20 border-red-600/40'
            }`}>
              <span className="text-2xl flex-shrink-0">
                {result.success ? '✅' : '❌'}
              </span>
              <div>
                <p className={`text-sm font-semibold ${
                  result.success ? 'text-green-300' : 'text-red-300'
                }`}>
                  {result.message}
                </p>
                {result.success && (
                  <div className="flex gap-3 mt-2">
                    {result.points && (
                      <span className="text-green-400 text-xs font-bold">
                        +{result.points} pts
                      </span>
                    )}
                    {result.tokensEarned && (
                      <span className="text-cyan-400 text-xs font-bold">
                        +{result.tokensEarned} 🪙
                      </span>
                    )}
                  </div>
                )}
                {result.success && result.aiRecommendation && (
                  <div className="mt-2 bg-purple-900/20 border border-purple-600/20 rounded-lg p-2">
                    <p className="text-purple-400 text-xs font-bold uppercase tracking-wider mb-1">
                      AI Recommendation
                    </p>
                    <p className="text-gray-300 text-xs">
                      {result.aiRecommendation.message}
                    </p>
                    {result.aiRecommendation.nextChallenge && (
                      <p className="text-cyan-400 text-xs mt-1">
                        Next: {result.aiRecommendation.nextChallenge}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Submit button */}
          {!result?.success && (
            <button
              onClick={submit}
              disabled={loading || !flag.trim()}
              className="w-full bg-green-600 hover:bg-green-500 active:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-xl py-3.5 text-sm tracking-wider uppercase transition"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Checking flag...
                </span>
              ) : (
                '🚩 Submit Flag'
              )}
            </button>
          )}

          {result?.success && (
            <p className="text-center text-green-400 text-sm animate-pulse">
              ✅ Closing in a moment...
            </p>
          )}
        </div>
      </div>
    </div>
  );
}