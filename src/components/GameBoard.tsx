import React, { useMemo } from 'react';
import { Award, Dices, Flag, Lock } from 'lucide-react';
import {
  BOARD_COLS,
  BOARD_CONNECTIONS,
  BOARD_ROWS,
  TOTAL_SQUARES,
  getSquareCoordinates,
} from '../data/boardConfig';
import { BoardConnection, Player } from '../types/game';
import { CartoonCharacter } from './CartoonCharacter';

interface GameBoardProps {
  players: Player[];
  activePlayerId: number;
  boardEvent: {
    text: string;
    type: 'ladder' | 'snake' | 'exact' | 'info';
  } | null;
  diceValue: number | null;
  canRollDice: boolean;
  isDiceRolling: boolean;
  isDiceMoving: boolean;
  onRollDice: () => void;
}

const TILE_PALETTE = [
  { bg: '#FDE68A', border: '#F59E0B' }, // Sunny Gold
  { bg: '#BAE6FD', border: '#0EA5E9' }, // Sky Blue
  { bg: '#A7F3D0', border: '#10B981' }, // Mint Emerald
  { bg: '#FECDD3', border: '#F43F5E' }, // Coral Pink
  { bg: '#DDD6FE', border: '#8B5CF6' }, // Lavender Grape
  { bg: '#FED7AA', border: '#F97316' }, // Tangerine
  { bg: '#99F6E4', border: '#14B8A6' }, // Aqua Teal
  { bg: '#D9F99D', border: '#84CC16' }, // Spring Lime
];

function renderLadderSvg(conn: BoardConnection) {
  const start = getSquareCoordinates(conn.from);
  const end = getSquareCoordinates(conn.to);
  const dx = end.svgX - start.svgX;
  const dy = end.svgY - start.svgY;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  // Perpendicular vector for ladder width
  const px = -uy * 1.25;
  const py = ux * 1.25;

  const rungCount = Math.max(4, Math.floor(len / 3.6));
  const rungs = Array.from({ length: rungCount - 1 }, (_, i) => {
    const t = (i + 1) / rungCount;
    const cx = start.svgX + dx * t;
    const cy = start.svgY + dy * t;
    return {
      x1: cx - px,
      y1: cy - py,
      x2: cx + px,
      y2: cy + py,
    };
  });

  return (
    <g key={conn.id} opacity="0.92">
      {/* Soft shadow */}
      <line
        x1={start.svgX - px + 0.3}
        y1={start.svgY - py + 0.4}
        x2={end.svgX - px + 0.3}
        y2={end.svgY - py + 0.4}
        stroke="rgba(15,23,42,0.16)"
        strokeWidth="1.05"
        strokeLinecap="round"
      />
      <line
        x1={start.svgX + px + 0.3}
        y1={start.svgY + py + 0.4}
        x2={end.svgX + px + 0.3}
        y2={end.svgY + py + 0.4}
        stroke="rgba(15,23,42,0.16)"
        strokeWidth="1.05"
        strokeLinecap="round"
      />

      {/* Rungs */}
      {rungs.map((r, idx) => (
        <line
          key={idx}
          x1={r.x1}
          y1={r.y1}
          x2={r.x2}
          y2={r.y2}
          stroke={conn.secondaryColor}
          strokeWidth="0.95"
          strokeLinecap="round"
        />
      ))}
      {rungs.map((r, idx) => (
        <line
          key={`inner-${idx}`}
          x1={r.x1}
          y1={r.y1}
          x2={r.x2}
          y2={r.y2}
          stroke={conn.primaryColor}
          strokeWidth="0.48"
          strokeLinecap="round"
        />
      ))}

      {/* Side Rails */}
      <line
        x1={start.svgX - px}
        y1={start.svgY - py}
        x2={end.svgX - px}
        y2={end.svgY - py}
        stroke={conn.primaryColor}
        strokeWidth="0.95"
        strokeLinecap="round"
      />
      <line
        x1={start.svgX + px}
        y1={start.svgY + py}
        x2={end.svgX + px}
        y2={end.svgY + py}
        stroke={conn.primaryColor}
        strokeWidth="0.95"
        strokeLinecap="round"
      />
    </g>
  );
}

function renderSnakeSvg(conn: BoardConnection, idx: number) {
  const head = getSquareCoordinates(conn.from);
  const tail = getSquareCoordinates(conn.to);

  const dx = tail.svgX - head.svgX;
  const dy = tail.svgY - head.svgY;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  const waveAmp = idx % 2 === 0 ? 5.0 : -5.0;

  const cp1x = head.svgX + dx * 0.33 + nx * waveAmp;
  const cp1y = head.svgY + dy * 0.33 + ny * waveAmp;
  const cp2x = head.svgX + dx * 0.66 - nx * waveAmp;
  const cp2y = head.svgY + dy * 0.66 - ny * waveAmp;

  const pathData = `M ${head.svgX} ${head.svgY} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${tail.svgX} ${tail.svgY}`;

  return (
    <g key={conn.id} opacity="0.93">
      {/* Shadow */}
      <path
        d={pathData}
        fill="none"
        stroke="rgba(15,23,42,0.16)"
        strokeWidth="2.6"
        strokeLinecap="round"
        transform="translate(0.35, 0.45)"
      />
      {/* Outer outline */}
      <path
        d={pathData}
        fill="none"
        stroke={conn.secondaryColor}
        strokeWidth="2.35"
        strokeLinecap="round"
      />
      {/* Main snake body */}
      <path
        d={pathData}
        fill="none"
        stroke={conn.primaryColor}
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      {/* Cute spots along body */}
      <path
        d={pathData}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="0.8"
        strokeDasharray="0.2 2.9"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Cartoon Snake Head at `from` */}
      <g transform={`translate(${head.svgX}, ${head.svgY})`}>
        {/* Cute forked tongue */}
        <path
          d="M 0 1.9 L 0 3.6 M 0 3.6 L -0.75 4.3 M 0 3.6 L 0.75 4.3"
          stroke="#FB7185"
          strokeWidth="0.45"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="0" cy="0" r="2.2" fill={conn.primaryColor} stroke={conn.secondaryColor} strokeWidth="0.45" />
        {/* Eyes */}
        <circle cx="-0.82" cy="-0.5" r="0.7" fill="#FFFFFF" />
        <circle cx="0.82" cy="-0.5" r="0.7" fill="#FFFFFF" />
        <circle cx="-0.78" cy="-0.45" r="0.35" fill="#0F172A" />
        <circle cx="0.86" cy="-0.45" r="0.35" fill="#0F172A" />
        {/* Friendly smile */}
        <path d="M -0.75 0.9 Q 0 1.5 0.75 0.9" fill="none" stroke={conn.secondaryColor} strokeWidth="0.4" strokeLinecap="round" />
      </g>
    </g>
  );
}

export const GameBoard: React.FC<GameBoardProps> = ({
  players,
  activePlayerId,
  boardEvent,
  diceValue,
  canRollDice,
  isDiceRolling,
  isDiceMoving,
  onRollDice,
}) => {
  // Build 40 cells in CSS grid order (row 0 col 0 -> row 4 col 7)
  const cells = useMemo(() => {
    const grid: number[] = [];
    for (let row = 0; row < BOARD_ROWS; row++) {
      const rowFromBottom = BOARD_ROWS - 1 - row;
      for (let col = 0; col < BOARD_COLS; col++) {
        const indexInRow = rowFromBottom % 2 === 0 ? col : BOARD_COLS - 1 - col;
        const squareNum = rowFromBottom * BOARD_COLS + indexInRow + 1;
        grid.push(squareNum);
      }
    }
    return grid;
  }, []);

  const connectionByStart = useMemo(() => {
    const map = new Map<number, BoardConnection>();
    BOARD_CONNECTIONS.forEach((c) => map.set(c.from, c));
    return map;
  }, []);

  // Group players by square so overlapping tokens fan out neatly
  const playersBySquare = useMemo(() => {
    const map = new Map<number, Player[]>();
    players.forEach((p) => {
      const list = map.get(p.position) || [];
      list.push(p);
      map.set(p.position, list);
    });
    return map;
  }, [players]);

  const ladders = BOARD_CONNECTIONS.filter((c) => c.type === 'ladder');
  const snakes = BOARD_CONNECTIONS.filter((c) => c.type === 'snake');

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border-4 border-indigo-900 bg-indigo-950 shadow-md">
      {/* Board Grid Area */}
      <div className="relative aspect-[8/5] w-full overflow-hidden bg-indigo-900 p-1">
        {/* 8x5 Grid Squares */}
        <div className="grid h-full w-full grid-cols-8 grid-rows-5 gap-0.5 rounded-xl overflow-hidden bg-teal-700">
          {cells.map((squareNum) => {
            const coord = getSquareCoordinates(squareNum);
            const tileTheme =
              squareNum === TOTAL_SQUARES
                ? { bg: '#FCD34D', border: '#D97706' }
                : squareNum === 1
                ? { bg: '#7DD3FC', border: '#0284C7' }
                : TILE_PALETTE[(coord.row * 3 + coord.col) % TILE_PALETTE.length];
            const conn = connectionByStart.get(squareNum);

            return (
              <div
                key={squareNum}
                style={{
                  backgroundColor: tileTheme.bg,
                  boxShadow: `inset 0 0 0 2px ${tileTheme.border}`,
                }}
                className="relative flex flex-col justify-between p-1 sm:p-1.5 select-none"
              >
                <div className="flex items-start justify-between gap-0.5">
                  <span
                    className={`font-mono text-xs sm:text-sm font-bold tabular-nums leading-none ${
                      squareNum === TOTAL_SQUARES
                        ? 'text-amber-950'
                        : squareNum === 1
                        ? 'text-sky-950'
                        : 'text-slate-900'
                    }`}
                  >
                    {squareNum}
                  </span>
                  {conn && (
                    <span
                      className={`hidden sm:inline-block font-mono text-[10px] font-bold leading-none ${
                        conn.type === 'ladder' ? 'text-emerald-800' : 'text-rose-800'
                      }`}
                      title={`${conn.label}: ${conn.from} to ${conn.to}`}
                    >
                      {conn.type === 'ladder' ? `↑${conn.to}` : `↓${conn.to}`}
                    </span>
                  )}
                </div>

                {squareNum === 1 && (
                  <div className="flex items-center justify-center gap-0.5 text-sky-700">
                    <Flag className="h-3.5 w-3.5" />
                    <span className="hidden md:inline text-[10px] font-bold uppercase tracking-tight">
                      Start
                    </span>
                  </div>
                )}

                {squareNum === TOTAL_SQUARES && (
                  <div className="flex items-center justify-center gap-0.5 text-amber-600">
                    <Award className="h-4 w-4" />
                    <span className="hidden md:inline text-[10px] font-bold uppercase tracking-tight">
                      Win
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* SVG Overlay for Ladders & Cartoon Snakes */}
        <svg
          viewBox={`0 0 ${BOARD_COLS * 10} ${BOARD_ROWS * 10}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {ladders.map((ladder) => renderLadderSvg(ladder))}
          {snakes.map((snake, idx) => renderSnakeSvg(snake, idx))}
        </svg>

        {/* Animated Player Tokens Layer */}
        <div className="pointer-events-none absolute inset-0">
          {players.map((player) => {
            const coord = getSquareCoordinates(player.position);
            const occupants = playersBySquare.get(player.position) || [player];
            const indexInSquare = occupants.findIndex((p) => p.id === player.id);

            // Neat quadrant offset when multiple tokens share a square
            let offsetX = 0;
            let offsetY = 0;
            if (occupants.length === 2) {
              offsetX = indexInSquare === 0 ? -2.2 : 2.2;
              offsetY = indexInSquare === 0 ? -1.4 : 1.8;
            } else if (occupants.length >= 3) {
              const offsets = [
                { x: -2.2, y: -2.6 },
                { x: 2.2, y: -2.6 },
                { x: -2.2, y: 2.6 },
                { x: 2.2, y: 2.6 },
              ];
              const chosen = offsets[indexInSquare % 4];
              offsetX = chosen.x;
              offsetY = chosen.y;
            }

            const isActive = player.id === activePlayerId;

            return (
              <div
                key={player.id}
                style={{
                  left: `${coord.xPercent + offsetX}%`,
                  top: `${coord.yPercent + offsetY}%`,
                  zIndex: isActive ? 30 : 20 + player.id,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ease-out"
              >
                <div
                  style={{
                    borderColor: player.accentColor,
                  }}
                  className={`relative flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-full border-2 bg-white shadow-md transition-transform duration-200 ${
                    isActive ? 'scale-115 ring-3 ring-amber-400/80' : 'scale-95'
                  }`}
                >
                  <CartoonCharacter
                    config={player.character}
                    variant="token"
                    className="h-6 w-6 sm:h-8 sm:w-8"
                  />
                  <span
                    style={{ backgroundColor: player.accentColor }}
                    className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded px-1 text-[8px] sm:text-[9px] font-bold leading-tight text-white shadow-sm whitespace-nowrap"
                  >
                    P{player.id}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Transient Board Action Toast (Ladder / Snake / Exact Roll) */}
        {boardEvent && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-40 flex justify-center animate-pop-in">
            <div
              className={`rounded-xl border px-4 py-2 text-xs sm:text-sm font-bold shadow-lg ${
                boardEvent.type === 'ladder'
                  ? 'border-emerald-300 bg-emerald-600 text-white'
                  : boardEvent.type === 'snake'
                  ? 'border-rose-300 bg-rose-600 text-white'
                  : 'border-amber-300 bg-amber-500 text-slate-950'
              }`}
            >
              {boardEvent.text}
            </div>
          </div>
        )}
      </div>

      {/* Integrated On-Board Roll Dice Dock for 2D View */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-amber-400/90 bg-indigo-950 px-4 py-3 text-white">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            disabled={!canRollDice}
            onClick={onRollDice}
            aria-label="Roll dice on board"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 font-mono text-lg font-extrabold tabular-nums transition-transform ${
              isDiceRolling
                ? 'animate-spin border-sky-400 bg-sky-500/20 text-sky-200'
                : canRollDice
                ? 'cursor-pointer border-emerald-400 bg-emerald-500/20 text-emerald-200 hover:scale-105'
                : 'cursor-not-allowed border-indigo-700 bg-indigo-900 text-indigo-200'
            }`}
          >
            {diceValue ?? '–'}
          </button>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold text-white">
              {isDiceRolling
                ? 'Rolling dice on the board...'
                : isDiceMoving
                ? `Rolled ${diceValue}! Advancing player...`
                : canRollDice
                ? 'Dice Unlocked! Click Roll Dice on the board'
                : 'Answer correctly to unlock the board Roll Dice button'}
            </div>
            <div className="text-[11px] text-indigo-200">
              Exact roll required to land on square {TOTAL_SQUARES}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={!canRollDice}
          onClick={onRollDice}
          className={`flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 py-2.5 text-sm font-extrabold transition-all ${
            canRollDice
              ? 'cursor-pointer bg-emerald-500 text-slate-950 shadow-[0_4px_0_#047857] hover:bg-emerald-400 active:translate-y-0.5 active:shadow-[0_1px_0_#047857]'
              : isDiceRolling
              ? 'cursor-wait bg-sky-600 text-white'
              : 'cursor-not-allowed border border-indigo-700 bg-indigo-900 text-indigo-300'
          }`}
        >
          {canRollDice ? (
            <>
              <Dices className="h-4 w-4" />
              <span>Roll Dice</span>
            </>
          ) : isDiceRolling ? (
            <>
              <Dices className="h-4 w-4" />
              <span>Rolling...</span>
            </>
          ) : isDiceMoving ? (
            <>
              <Dices className="h-4 w-4" />
              <span className="font-mono tabular-nums">Rolled {diceValue}</span>
            </>
          ) : (
            <>
              <Lock className="h-4 w-4" />
              <span>Roll Dice Locked</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
