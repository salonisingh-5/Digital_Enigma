import { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function DailyBonus() {
  const { sync }  = useAuth() || {};
  const [loading,  setLoading]  = useState(false);
  const [result,   setResult]   = useState(null);
  const [checking, setChecking] = useState(true);

  // Check status on load
  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    setChecking(true);
    try {
      // Do a dry-run by calling with GET-like approach
      // We just show the button — actual claim happens on click
      setChecking(false);
    } catch {
      setChecking(false);
    }
  };

  const claim = async () => {
    setLoading(true);
    setResult(null);
    try {
      const res = await api.post('/tokens/daily');
      setResult(res.data);
      if (res.data.success && sync) {
        await sync();
      }
    } catch (e) {
      const err = e.response?.data?.error || e.message || 'Failed to claim';
      setResult({ success: false, message: err });
    } finally {
      setLoading(false);
    }
  };

  // Already claimed — show cooldown
  if (result && !result.success && result.hoursLeft) {
    return (
      <div className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-center space-y-1">
        <p className="text-gray-400 text-sm">⏰ Daily bonus already claimed</p>
        <p className="text-gray-500 text-xs">
          Come back in <span className="text-yellow-400 font-bold">{result.hoursLeft}h</span>
        </p>
        <div className="w-full bg-gray-700 rounded-full h-1 mt-2">
          <div
            className="bg-yellow-500 h-1 rounded-full transition-all"
            style={{ width: `${Math.max(0, ((24 - result.hoursLeft) / 24) * 100)}%` }}
          />
        </div>
      </div>
    );
  }

  // Success claimed
  if (result?.success) {
    return (
      <div className="bg-green-900/20 border border-green-600/30 rounded-xl px-4 py-3 text-center space-y-1">
        <p className="text-green-300 text-sm font-bold">🎉 {result.message}</p>
        <p className="text-green-500 text-xs">New balance: {result.tokens} 🪙</p>
      </div>
    );
  }

  return (
    <button
      onClick={claim}
      disabled={loading}
      className="w-full bg-yellow-600/20 hover:bg-yellow-600/30 active:bg-yellow-600/40 border border-yellow-500/40 disabled:opacity-40 text-yellow-300 font-bold rounded-xl py-3 text-sm tracking-wider uppercase transition flex items-center justify-center gap-2"
    >
      {loading ? (
        <>
          <span className="w-4 h-4 border-2 border-yellow-300 border-t-transparent rounded-full animate-spin" />
          Claiming...
        </>
      ) : (
        <>
          <span>🎁</span>
          <span>Claim Daily +100 Tokens</span>
        </>
      )}
    </button>
  );
}