import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Player } from '../types/game';
import { CartoonCharacter } from './CartoonCharacter';

interface ScoreboardPanelProps {
  players: Player[];
  activePlayerId: number;
}

export const ScoreboardPanel: React.FC<ScoreboardPanelProps> = ({
  players,
  activePlayerId,
}) => {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Player Scoreboard &amp; Progress
        </h3>
        <span className="text-xs text-slate-500">Goal: Square 100</span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
        {players.map((p) => {
          const isActive = p.id === activePlayerId;
          const progressPct = Math.min(100, Math.max(1, p.position));

          return (
            <div
              key={p.id}
              className={`flex items-center gap-3 rounded-xl border p-2.5 transition-colors ${
                isActive
                  ? 'border-sky-500 bg-sky-50/70'
                  : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <div
                style={{ borderColor: p.accentColor }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 bg-white"
              >
                <CartoonCharacter config={p.character} variant="token" className="h-8 w-8" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="truncate text-sm font-bold text-slate-900">
                      {p.name.trim() || `Player ${p.id}`}
                    </span>
                    {isActive && (
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-sky-700 whitespace-nowrap shrink-0">
                        <ArrowRight className="h-3 w-3" />
                        Turn
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono text-xs tabular-nums">
                    <span className="font-extrabold text-amber-700">
                      {p.points} pts
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="font-bold text-slate-700">
                      Sq {p.position}/100
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    style={{
                      width: `${progressPct}%`,
                      backgroundColor: p.accentColor,
                    }}
                    className="h-full rounded-full transition-all duration-300"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
