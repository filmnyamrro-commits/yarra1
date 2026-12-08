import React, { useMemo } from 'react';
import { Award, Flag } from 'lucide-react';
import { BOARD_CONNECTIONS, getSquareCoordinates } from '../data/boardConfig';
import { BoardConnection, Player } from '../types/game';
import { CartoonCharacter } from './CartoonCharacter';

interface GameBoardProps {
  players: Player[];
  activePlayerId: number;
  boardEvent: {
    text: string;
    type: 'ladder' | 'snake' | 'exact' | 'info';
  } | null;
}

const TILE_PALETTE = [
  '#FFFBEB', // warm cream
  '#EFF6FF', // sky mist
  '#ECFDF5', // mint breeze
  '#FEF2F2', // rose blush
  '#F5F3FF', // lavender mist
];

function renderLadderSvg(conn: BoardConnection) {
  const start = getSquareCoordinates(conn.from);
  const end = getSquareCoordinates(conn.to);
  const dx = end.xPercent - start.xPercent;
  const dy = end.yPercent - start.yPercent;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  // Perpendicular vector for ladder width
  const px = -uy * 1.45;
  const py = ux * 1.45;

  const rungCount = Math.max(4, Math.floor(len / 4.2));
  const rungs = Array.from({ length: rungCount - 1 }, (_, i) => {
    const t = (i + 1) / rungCount;
    const cx = start.xPercent + dx * t;
    const cy = start.yPercent + dy * t;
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
        x1={start.xPercent - px + 0.35}
        y1={start.yPercent - py + 0.45}
        x2={end.xPercent - px + 0.35}
        y2={end.yPercent - py + 0.45}
        stroke="rgba(15,23,42,0.16)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <line
        x1={start.xPercent + px + 0.35}
        y1={start.yPercent + py + 0.45}
        x2={end.xPercent + px + 0.35}
        y2={end.yPercent + py + 0.45}
        stroke="rgba(15,23,42,0.16)"
        strokeWidth="1.2"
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
          strokeWidth="1.1"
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
          strokeWidth="0.55"
          strokeLinecap="round"
        />
      ))}

      {/* Side Rails */}
      <line
        x1={start.xPercent - px}
        y1={start.yPercent - py}
        x2={end.xPercent - px}
        y2={end.yPercent - py}
        stroke={conn.primaryColor}
        strokeWidth="1.05"
        strokeLinecap="round"
      />
      <line
        x1={start.xPercent + px}
        y1={start.yPercent + py}
        x2={end.xPercent + px}
        y2={end.yPercent + py}
        stroke={conn.primaryColor}
        strokeWidth="1.05"
        strokeLinecap="round"
      />
    </g>
  );
}

function renderSnakeSvg(conn: BoardConnection, idx: number) {
  const head = getSquareCoordinates(conn.from);
  const tail = getSquareCoordinates(conn.to);

  const dx = tail.xPercent - head.xPercent;
  const dy = tail.yPercent - head.yPercent;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  const waveAmp = idx % 2 === 0 ? 6.5 : -6.5;

  const cp1x = head.xPercent + dx * 0.33 + nx * waveAmp;
  const cp1y = head.yPercent + dy * 0.33 + ny * waveAmp;
  const cp2x = head.xPercent + dx * 0.66 - nx * waveAmp;
  const cp2y = head.yPercent + dy * 0.66 - ny * waveAmp;

  const pathData = `M ${head.xPercent} ${head.yPercent} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${tail.xPercent} ${tail.yPercent}`;

  return (
    <g key={conn.id} opacity="0.93">
      {/* Shadow */}
      <path
        d={pathData}
        fill="none"
        stroke="rgba(15,23,42,0.16)"
        strokeWidth="3.2"
        strokeLinecap="round"
        transform="translate(0.4, 0.5)"
      />
      {/* Outer outline */}
      <path
        d={pathData}
        fill="none"
        stroke={conn.secondaryColor}
        strokeWidth="2.9"
        strokeLinecap="round"
      />
      {/* Main snake body */}
      <path
        d={pathData}
        fill="none"
        stroke={conn.primaryColor}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Cute spots along body */}
      <path
        d={pathData}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="0.95"
        strokeDasharray="0.2 3.4"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Cartoon Snake Head at `from` */}
      <g transform={`translate(${head.xPercent}, ${head.yPercent})`}>
        {/* Cute forked tongue */}
        <path
          d="M 0 2.3 L 0 4.3 M 0 4.3 L -0.9 5.2 M 0 4.3 L 0.9 5.2"
          stroke="#FB7185"
          strokeWidth="0.55"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="0" cy="0" r="2.7" fill={conn.primaryColor} stroke={conn.secondaryColor} strokeWidth="0.55" />
        {/* Eyes */}
        <circle cx="-1" cy="-0.6" r="0.85" fill="#FFFFFF" />
        <circle cx="1" cy="-0.6" r="0.85" fill="#FFFFFF" />
        <circle cx="-0.95" cy="-0.55" r="0.42" fill="#0F172A" />
        <circle cx="1.05" cy="-0.55" r="0.42" fill="#0F172A" />
        {/* Friendly smile */}
        <path d="M -0.9 1.1 Q 0 1.8 0.9 1.1" fill="none" stroke={conn.secondaryColor} strokeWidth="0.45" strokeLinecap="round" />
      </g>
    </g>
  );
}

export const GameBoard: React.FC<GameBoardProps> = ({
  players,
  activePlayerId,
  boardEvent,
}) => {
  // Build 100 cells in CSS grid order (row 0 col 0 -> row 9 col 9)
  const cells = useMemo(() => {
    const grid: number[] = [];
    for (let row = 0; row < 10; row++) {
      const rowFromBottom = 9 - row;
      for (let col = 0; col < 10; col++) {
        const indexInRow = rowFromBottom % 2 === 0 ? col : 9 - col;
        const squareNum = rowFromBottom * 10 + indexInRow + 1;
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
    <div className="relative w-full">
      {/* Board Frame */}
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl border-4 border-slate-800 bg-white shadow-md">
        {/* 10x10 Grid Squares */}
        <div className="grid h-full w-full grid-cols-10 grid-rows-10">
          {cells.map((squareNum) => {
            const coord = getSquareCoordinates(squareNum);
            const tileBg =
              squareNum === 100
                ? '#FEF3C7'
                : squareNum === 1
                ? '#DBEAFE'
                : TILE_PALETTE[(coord.row * 3 + coord.col) % TILE_PALETTE.length];
            const conn = connectionByStart.get(squareNum);

            return (
              <div
                key={squareNum}
                style={{ backgroundColor: tileBg }}
                className="relative flex flex-col justify-between border-[0.5px] border-slate-200/90 p-0.5 sm:p-1 select-none"
              >
                <div className="flex items-start justify-between gap-0.5">
                  <span
                    className={`font-mono text-[10px] sm:text-xs font-bold tabular-nums leading-none ${
                      squareNum === 100
                        ? 'text-amber-800'
                        : squareNum === 1
                        ? 'text-sky-800'
                        : 'text-slate-700'
                    }`}
                  >
                    {squareNum}
                  </span>
                  {conn && (
                    <span
                      className={`hidden sm:inline-block font-mono text-[9px] font-bold leading-none ${
                        conn.type === 'ladder' ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                      title={`${conn.label}: ${conn.from} to ${conn.to}`}
                    >
                      {conn.type === 'ladder' ? `↑${conn.to}` : `↓${conn.to}`}
                    </span>
                  )}
                </div>

                {squareNum === 1 && (
                  <div className="flex items-center justify-center gap-0.5 text-sky-700">
                    <Flag className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    <span className="hidden md:inline text-[9px] font-bold uppercase tracking-tight">
                      Start
                    </span>
                  </div>
                )}

                {squareNum === 100 && (
                  <div className="flex items-center justify-center gap-0.5 text-amber-600">
                    <Award className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span className="hidden md:inline text-[9px] font-bold uppercase tracking-tight">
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
          viewBox="0 0 100 100"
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
              offsetX = indexInSquare === 0 ? -1.8 : 1.8;
              offsetY = indexInSquare === 0 ? -1.0 : 1.4;
            } else if (occupants.length >= 3) {
              const offsets = [
                { x: -1.9, y: -1.7 },
                { x: 1.9, y: -1.7 },
                { x: -1.9, y: 1.8 },
                { x: 1.9, y: 1.8 },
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
    </div>
  );
};
