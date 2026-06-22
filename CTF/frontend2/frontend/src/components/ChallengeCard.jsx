import { useState } from 'react';
import HintModal  from './HintModal';
import FlagSubmit from './FlagSubmit';

const DIFF = {
  1: { label:'Easy',   color:'text-green-400',  dot:'bg-green-400',  bg:'bg-green-900/10 border-green-600/20'  },
  2: { label:'Medium', color:'text-yellow-400', dot:'bg-yellow-400', bg:'bg-yellow-900/10 border-yellow-600/20'},
  3: { label:'Hard',   color:'text-red-400',    dot:'bg-red-400',    bg:'bg-red-900/10 border-red-600/20'      },
};

const ZONE_COLORS = {
  crypto:    'border-purple-500/40',
  web:       'border-cyan-500/40',
  forensics: 'border-orange-500/40',
  database:  'border-green-500/40',
};

export default function ChallengeCard({ challenge, solvedIds, onSolved }) {
  const [showHint,    setShowHint]    = useState(false);
  const [showSubmit,  setShowSubmit]  = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  if (!challenge) return null;

  const safeIds = (solvedIds instanceof Set) ? solvedIds : new Set();
  const solved  = safeIds.has(challenge.id);
  const d       = DIFF[challenge.difficulty] || DIFF[1];
  const zBorder = ZONE_COLORS[challenge.zone] || 'border-gray-600/40';

  return (
    <>
      <div className={`bg-gray-900 border ${zBorder} rounded-2xl flex flex-col transition-all hover:border-opacity-80 ${
        solved ? 'opacity-80' : ''
      }`}>

        {/* ── Card Header ─────────────────────────────── */}
        <div className="p-5 flex flex-col gap-3 flex-1">

          {/* Title row */}
          <div className="flex justify-between items-start gap-2">
            <h3 className="text-white font-bold text-sm leading-tight flex-1">
              {challenge.title}
            </h3>
            {solved && <span className="text-green-400 text-lg flex-shrink-0">✅</span>}
          </div>

          {/* Difficulty + points */}
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full flex-shrink-0 ${d.dot}`} />
            <span className={`text-xs font-semibold uppercase tracking-wider ${d.color}`}>
              {d.label}
            </span>
            <span className="text-gray-600 text-xs">·</span>
            <span className="text-gray-400 text-xs font-medium">
              {challenge.base_points} pts
            </span>
            <span className="text-gray-600 text-xs">·</span>
            <span className="text-gray-500 text-xs">
              Zone: {challenge.zone}
            </span>
          </div>

          {/* Description — always visible */}
          <div className={`border rounded-xl p-3 ${d.bg}`}>
            <p className="text-gray-200 text-xs leading-relaxed">
              {challenge.description}
            </p>
          </div>

          {/* Expandable full details */}
          <button
            onClick={() => setShowDetails(v => !v)}
            className="text-left text-purple-400 hover:text-purple-300 text-xs transition flex items-center gap-1"
          >
            <span>{showDetails ? '▲' : '▼'}</span>
            <span>{showDetails ? 'Hide details' : 'View full challenge'}</span>
          </button>

          {showDetails && (
            <div className="bg-gray-800 rounded-xl p-4 space-y-2 border border-gray-700">
              <div className="flex justify-between items-center">
                <span className="text-gray-500 text-xs uppercase tracking-wider">Challenge</span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${d.bg} ${d.color}`}>
                  {d.label}
                </span>
              </div>
              <p className="text-white font-bold text-sm">{challenge.title}</p>
              <p className="text-gray-300 text-xs leading-relaxed">{challenge.description}</p>
              <div className="flex gap-4 pt-1">
                <div>
                  <p className="text-gray-600 text-xs uppercase">Points</p>
                  <p className="text-green-400 font-bold text-sm">{challenge.base_points}</p>
                </div>
                <div>
                  <p className="text-gray-600 text-xs uppercase">Hint cost</p>
                  <p className="text-yellow-400 font-bold text-sm">
                    {challenge.token_cost ?? 10} 🪙
                  </p>
                </div>
                <div>
                  <p className="text-gray-600 text-xs uppercase">Zone</p>
                  <p className="text-purple-400 font-bold text-sm capitalize">{challenge.zone}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Action Buttons ───────────────────────────── */}
        {solved ? (
          <div className="px-5 pb-5">
            <div className="bg-green-900/20 border border-green-600/20 rounded-xl py-3 text-center">
              <span className="text-green-400 text-xs tracking-wider uppercase font-bold">
                ✅ Challenge Solved!
              </span>
            </div>
          </div>
        ) : (
          <div className="px-5 pb-5 space-y-2">
            {/* Submit Flag button */}
            <button
              onClick={() => setShowSubmit(true)}
              className="w-full bg-green-600/20 hover:bg-green-600/30 active:bg-green-600/40 text-green-300 rounded-xl py-2.5 text-xs font-bold tracking-wider uppercase transition border border-green-600/30"
            >
              🚩 Submit Flag
            </button>

            {/* Hint button — full width, clearly visible */}
            <button
              onClick={() => setShowHint(true)}
              className="w-full bg-yellow-600/20 hover:bg-yellow-600/30 active:bg-yellow-600/40 text-yellow-300 rounded-xl py-2.5 text-xs font-bold tracking-wider uppercase transition border border-yellow-600/30 flex items-center justify-center gap-2"
            >
              <span>🔒</span>
              <span>Get AI Hint</span>
              <span className="bg-yellow-900/40 border border-yellow-600/30 rounded-lg px-2 py-0.5 text-yellow-400 font-mono">
                −{challenge.token_cost ?? 10} 🪙
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Modals — rendered outside card */}
      {showHint && (
        <HintModal
          challenge={challenge}
          onClose={() => setShowHint(false)}
        />
      )}
      {showSubmit && (
        <FlagSubmit
          challenge={challenge}
          onSolved={() => {
            onSolved?.();
            setShowSubmit(false);
          }}
          onClose={() => setShowSubmit(false)}
        />
      )}
    </>
  );
}