import { useEffect } from 'react';
import { useTimer } from '../hooks/useTimer';

export default function ChallengeTimer({ challengeId, onSolved, solved }) {
  const { elapsed, formatted, stop } = useTimer(challengeId);

  useEffect(() => {
    if (solved) stop();
  }, [solved]);

  const getColor = () => {
    if (elapsed < 120) return 'text-green-400';
    if (elapsed < 300) return 'text-yellow-400';
    return 'text-red-400';
  };

  return (
    <div className="flex items-center gap-2 bg-gray-800 border border-gray-700 rounded-xl px-3 py-1.5">
      <span className={`text-sm ${solved ? 'text-green-400' : 'animate-pulse'}`}>
        {solved ? '⏱' : '🔴'}
      </span>
      <span className={`font-mono text-sm font-bold ${solved ? 'text-green-400' : getColor()}`}>
        {formatted}
      </span>
      {!solved && elapsed > 0 && (
        <span className="text-gray-600 text-xs">
          {elapsed < 60 ? 'Just started' : elapsed < 300 ? 'Keep going' : 'Take a hint?'}
        </span>
      )}
    </div>
  );
}