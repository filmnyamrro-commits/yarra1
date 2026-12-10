import React from 'react';
import { Dices, Lock } from 'lucide-react';
import { TOTAL_SQUARES } from '../data/boardConfig';

interface Dice3DProps {
  value: number | null;
  spinNonce: number;
  isLocked: boolean;
  isRolling: boolean;
  isMoving: boolean;
  onRoll: () => void;
}

const FACE_TRANSFORMS: Record<number, { rx: number; ry: number }> = {
  1: { rx: 0, ry: 0 },
  2: { rx: 0, ry: 180 },
  3: { rx: 0, ry: -90 },
  4: { rx: 0, ry: 90 },
  5: { rx: -90, ry: 0 },
  6: { rx: 90, ry: 0 },
};

const PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function DiceFace({ pips, transform }: { pips: number; transform: string }) {
  const activeIndices = PIP_POSITIONS[pips] || [];
  return (
    <div
      className="dice-face absolute inset-0 rounded-2xl border-2 border-slate-200 bg-gradient-to-br from-white via-slate-50 to-slate-200 p-3 shadow-[inset_0_2px_6px_rgba(255,255,255,0.9),inset_0_-3px_8px_rgba(15,23,42,0.12)] grid grid-cols-3 grid-rows-3 place-items-center"
      style={{ transform }}
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`h-3 w-3 rounded-full shadow-inner transition-opacity ${
            activeIndices.includes(idx)
              ? pips === 1
                ? 'bg-rose-600 scale-125'
                : 'bg-slate-900'
              : 'opacity-0'
          }`}
        />
      ))}
    </div>
  );
}

export const Dice3D: React.FC<Dice3DProps> = ({
  value,
  spinNonce,
  isLocked,
  isRolling,
  isMoving,
  onRoll,
}) => {
  const face = value ?? 1;
  const target = FACE_TRANSFORMS[face] || FACE_TRANSFORMS[1];
  const extraTurns = spinNonce * 720;
  const tiltIdleX = isRolling ? 0 : -16;
  const tiltIdleY = isRolling ? 0 : 18;
  const rotateX = target.rx + extraTurns + tiltIdleX;
  const rotateY = target.ry + extraTurns + tiltIdleY;

  const canRoll = !isLocked && !isRolling && !isMoving;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-4">
        <div
          className={`dice-scene relative flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border ${
            isLocked
              ? 'border-slate-200 bg-slate-100 opacity-80'
              : 'border-sky-200 bg-gradient-to-b from-sky-50 to-sky-100/70'
          }`}
        >
          {/* Ground Shadow under 3D Cube */}
          <div
            className={`absolute bottom-2 h-3 w-14 rounded-full bg-slate-900/20 blur-[3px] transition-transform duration-300 ${
              isRolling ? 'scale-75 opacity-50' : 'scale-100 opacity-90'
            }`}
          />

          <div
            className={`dice-cube relative h-[76px] w-[76px] ${
              isRolling ? '-translate-y-2 scale-110' : 'translate-y-0 scale-100'
            }`}
            style={{
              transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
            }}
          >
            <DiceFace pips={1} transform="translateZ(38px)" />
            <DiceFace pips={2} transform="rotateY(180deg) translateZ(38px)" />
            <DiceFace pips={3} transform="rotateY(90deg) translateZ(38px)" />
            <DiceFace pips={4} transform="rotateY(-90deg) translateZ(38px)" />
            <DiceFace pips={5} transform="rotateX(90deg) translateZ(38px)" />
            <DiceFace pips={6} transform="rotateX(-90deg) translateZ(38px)" />
          </div>
          {isLocked && (
            <div
              className="absolute -right-1.5 -top-1.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-700 text-white shadow-sm"
              title="Dice locked until you answer correctly"
            >
              <Lock className="h-3.5 w-3.5" />
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            3D Science Dice
          </div>
          {isLocked ? (
            <p className="mt-0.5 text-sm font-semibold text-slate-700">
              Locked — Answer correctly to roll
            </p>
          ) : isRolling ? (
            <p className="mt-0.5 text-sm font-bold text-sky-700">Rolling the 3D dice...</p>
          ) : isMoving ? (
            <p className="mt-0.5 text-sm font-bold text-emerald-700">
              Rolled a <span className="font-mono tabular-nums">{value}</span>! Hopping...
            </p>
          ) : (
            <p className="mt-0.5 text-sm font-bold text-emerald-700">
              Unlocked! Roll to advance
            </p>
          )}
          <p className="mt-0.5 text-xs text-slate-500">
            Exact roll required to land on square {TOTAL_SQUARES}.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRoll}
        disabled={!canRoll}
        className={`flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 py-2.5 text-sm font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
          canRoll
            ? 'cursor-pointer bg-sky-600 text-white shadow-[0_4px_0_#0369A1] hover:bg-sky-700 active:translate-y-0.5 active:shadow-[0_1px_0_#0369A1]'
            : 'cursor-not-allowed bg-slate-100 text-slate-400'
        }`}
      >
        {isLocked ? (
          <>
            <Lock className="h-4 w-4" />
            <span>Dice Locked</span>
          </>
        ) : (
          <>
            <Dices className="h-4 w-4" />
            <span>{isRolling ? 'Rolling...' : 'Roll 3D Dice'}</span>
          </>
        )}
      </button>
    </div>
  );
};
