import React from 'react';
import { Award, RotateCcw, Users } from 'lucide-react';
import { Player } from '../types/game';
import { playClick } from '../utils/sound';
import { CartoonCharacter } from './CartoonCharacter';
import { CharacterPreview3D } from './CharacterPreview3D';

interface VictoryScreenProps {
  winner: Player;
  players: Player[];
  onPlayAgain: () => void;
  onCustomizeAgain: () => void;
}

const CONFETTI_COLORS = ['#0284C7', '#059669', '#D97706', '#E11D48', '#7C3AED'];

export const VictoryScreen: React.FC<VictoryScreenProps> = ({
  winner,
  players,
  onPlayAgain,
  onCustomizeAgain,
}) => {
  const sorted = [...players].sort((a, b) => {
    if (b.position !== a.position) return b.position - a.position;
    return b.correctCount - a.correctCount;
  });

  return (
    <div className="relative mx-auto max-w-4xl px-4 py-8 sm:px-6 overflow-hidden">
      {/* Gentle celebratory confetti burst */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-44 overflow-hidden" aria-hidden="true">
        {Array.from({ length: 18 }).map((_, idx) => (
          <span
            key={idx}
            style={{
              left: `${(idx * 5.5 + 4) % 96}%`,
              backgroundColor: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
              animationDelay: `${(idx % 5) * 0.14}s`,
            }}
            className="absolute top-0 h-3 w-2 rounded-xs animate-confetti"
          />
        ))}
      </div>

      <div className="relative rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm text-center">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700">
          <Award className="h-4 w-4" />
          <span>Square 100 Reached · Grand Science Champion</span>
        </div>

        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Congratulations, {winner.name.trim() || `Player ${winner.id}`}!
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-xl mx-auto">
          Amazing science teamwork from all four players! Everyone sharpened their brain power on the journey to square 100.
        </p>

        {/* Winning 3D Character Showcase */}
        <div className="mt-6 mx-auto max-w-xs">
          <CharacterPreview3D
            config={winner.character}
            accentColor={winner.accentColor}
            celebrate
            heightClass="h-60"
          />
        </div>

        {/* All 4 Players Final Standings */}
        <div className="mt-8 text-left">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
            Final Standings &amp; Science Stats
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {sorted.map((p, rank) => (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-4 ${
                  p.id === winner.id
                    ? 'border-amber-300 bg-amber-50/50'
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-sm font-extrabold text-slate-500 w-5">
                    #{rank + 1}
                  </span>
                  <div
                    style={{ borderColor: p.accentColor }}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 bg-white"
                  >
                    <CartoonCharacter config={p.character} variant="token" className="h-10 w-10" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900">
                      {p.name.trim() || `Player ${p.id}`}
                    </div>
                    <div className="text-xs text-slate-600">
                      <span className="font-mono tabular-nums font-semibold text-emerald-700">
                        {p.correctCount}
                      </span>{' '}
                      correct ·{' '}
                      <span className="font-mono tabular-nums">{p.wrongCount}</span> missed
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-base font-extrabold tabular-nums text-amber-700">
                    {p.points} pts
                  </div>
                  <div className="font-mono text-xs font-semibold tabular-nums text-slate-500">
                    Square {p.position}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              playClick();
              onPlayAgain();
            }}
            className="flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Play Again</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playClick();
              onCustomizeAgain();
            }}
            className="flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Users className="h-4 w-4" />
            <span>Customize Characters</span>
          </button>
        </div>
      </div>
    </div>
  );
};
