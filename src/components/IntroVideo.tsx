import React, { useEffect, useRef, useState } from 'react';
import { Film, Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { BOARD_COLS, TOTAL_SQUARES } from '../data/boardConfig';
import { Player } from '../types/game';
import { playClick, playIntroFanfare, speakIntro } from '../utils/sound';

interface IntroVideoProps {
  players: Player[];
  onComplete: () => void;
  autoAdvanceOnEnd?: boolean;
  ctaLabel?: string;
}

const TOTAL_DURATION = 8.0; // seconds

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawMiniCharacter(
  ctx: CanvasRenderingContext2D,
  player: Player,
  cx: number,
  cy: number,
  scale: number,
  bounceY: number
) {
  ctx.save();
  ctx.translate(cx, cy + bounceY);
  ctx.scale(scale, scale);

  const { character, accentColor } = player;

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 56 - bounceY * 0.4, 28, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pedestal base
  ctx.fillStyle = accentColor;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, -26, 40, 52, 14, 7);
  ctx.fill();
  ctx.stroke();

  // Torso
  ctx.fillStyle =
    character.outfitStyle === 'labcoat' ? '#FFFFFF' : character.outfitColor;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, -22, 8, 44, 34, 12);
  ctx.fill();
  ctx.stroke();

  // Hair back for longer styles
  if (
    character.hairStyle === 'wavy' ||
    character.hairStyle === 'bob' ||
    character.hairStyle === 'pigtails'
  ) {
    ctx.fillStyle = character.hairColor;
    ctx.beginPath();
    ctx.arc(0, -14, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head
  ctx.fillStyle = character.skinTone;
  ctx.beginPath();
  ctx.arc(0, -16, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair crown
  ctx.fillStyle = character.hairColor;
  ctx.beginPath();
  ctx.arc(0, -21, 24, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(-8, -16, 3.2, 0, Math.PI * 2);
  ctx.arc(8, -16, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Smile
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -12, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Glasses
  if (character.glasses !== 'none') {
    ctx.strokeStyle =
      character.glasses === 'goggles' ? '#0284C7' : '#1E293B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-8, -16, 6.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, -16, 6.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Name tag pill under pedestal
  ctx.fillStyle = '#0F172A';
  drawRoundedRect(ctx, -38, 60, 76, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = (player.name.trim() || `Player ${player.id}`).slice(0, 10);
  ctx.fillText(label, 0, 71);

  ctx.restore();
}

export const IntroVideo: React.FC<IntroVideoProps> = ({
  players,
  onComplete,
  autoAdvanceOnEnd = true,
  ctaLabel = 'Skip Intro',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progressTime, setProgressTime] = useState(0);

  const timeRef = useRef(0);
  const isPlayingRef = useRef(true);
  const finishedRef = useRef(false);
  const playersRef = useRef(players);
  const onCompleteRef = useRef(onComplete);
  const autoAdvanceRef = useRef(autoAdvanceOnEnd);

  playersRef.current = players;
  onCompleteRef.current = onComplete;
  autoAdvanceRef.current = autoAdvanceOnEnd;

  // Trigger audio fanfare + voice greeting on mount
  useEffect(() => {
    playIntroFanfare();
    const speechId = window.setTimeout(() => {
      speakIntro('Welcome to snake and leaders of science');
    }, 250);
    return () => {
      window.clearTimeout(speechId);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleTogglePlay = () => {
    playClick();
    if (timeRef.current >= TOTAL_DURATION) {
      timeRef.current = 0;
      finishedRef.current = false;
      setProgressTime(0);
      isPlayingRef.current = true;
      setIsPlaying(true);
      playIntroFanfare();
      speakIntro('Welcome to snake and leaders of science');
      return;
    }
    const next = !isPlayingRef.current;
    isPlayingRef.current = next;
    setIsPlaying(next);
  };

  const handleReplay = () => {
    playClick();
    timeRef.current = 0;
    finishedRef.current = false;
    setProgressTime(0);
    isPlayingRef.current = true;
    setIsPlaying(true);
    playIntroFanfare();
    speakIntro('Welcome to snake and leaders of science');
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    timeRef.current = val;
    finishedRef.current = false;
    setProgressTime(val);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1280;
    const H = 720;
    canvas.width = W;
    canvas.height = H;

    let rafId = 0;
    let lastTs = performance.now();
    let uiSyncAccum = 0;

    const renderFrame = (t: number) => {
      // Background cosmic sky-to-lab gradient
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, '#0B1D3A');
      bgGrad.addColorStop(0.55, '#0F3B5E');
      bgGrad.addColorStop(1, '#0F766E');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle animated starfield / molecules
      for (let i = 0; i < 36; i++) {
        const sx = ((i * 197 + t * 18) % (W + 40)) - 20;
        const sy = ((i * 113 + Math.sin(t + i) * 14) % (H - 80)) + 40;
        const r = (i % 3) + 1.5;
        ctx.fillStyle =
          i % 4 === 0 ? 'rgba(250, 204, 21, 0.55)' : 'rgba(186, 230, 253, 0.45)';
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating Science Planet (top-right)
      const planetX = W - 180 + Math.sin(t * 0.8) * 12;
      const planetY = 145 + Math.cos(t * 0.9) * 8;
      ctx.save();
      ctx.translate(planetX, planetY);
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 4, 88, 22, -0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Floating Atom Orbit (top-left)
      ctx.save();
      ctx.translate(155, 145);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
      ctx.lineWidth = 3;
      for (let a = 0; a < 3; a++) {
        ctx.save();
        ctx.rotate(t * 0.7 + (a * Math.PI) / 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, 62, 22, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Perspective 3D Checkerboard Floor sweeping in (t >= 1.6s)
      const boardAlpha = clamp01((t - 1.4) / 0.9);
      if (boardAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = boardAlpha;
        const floorY = 475;
        for (let row = 0; row < 4; row++) {
          const y1 = floorY + row * 52;
          const rowScale = 0.68 + row * 0.12;
          const tileW = 108 * rowScale;
          const totalW = tileW * BOARD_COLS;
          const startX = (W - totalW) / 2;
          for (let col = 0; col < BOARD_COLS; col++) {
            const colors = ['#FFFBEB', '#DBEAFE', '#ECFDF5', '#FCE7F3'];
            ctx.fillStyle = colors[(row + col) % colors.length];
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.2)';
            ctx.lineWidth = 2;
            drawRoundedRect(ctx, startX + col * tileW + 2, y1, tileW - 4, 44, 6);
            ctx.fill();
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Scene 2: Animated Ladder & Cute Slithering Snake (2.0s - 5.0s)
      const propsProgress = clamp01((t - 2.0) / 1.0);
      if (propsProgress > 0) {
        const easeP = easeOutCubic(propsProgress);

        // Rising 3D-styled Ladder on Left
        ctx.save();
        ctx.translate(225, 560 - easeP * 140);
        ctx.rotate(-0.22);
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-26, -160);
        ctx.lineTo(-26, 90);
        ctx.moveTo(26, -160);
        ctx.lineTo(26, 90);
        ctx.stroke();
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 7;
        for (let r = -130; r <= 65; r += 38) {
          ctx.beginPath();
          ctx.moveTo(-26, r);
          ctx.lineTo(26, r);
          ctx.stroke();
        }
        ctx.restore();

        // Cute Slithering Cartoon Snake on Right
        ctx.save();
        const snakeSlide = Math.sin(t * 3.5) * 14;
        const baseX = W - 260 + (1 - easeP) * 260;
        const baseY = 480;
        ctx.strokeStyle = '#047857';
        ctx.lineWidth = 30;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(baseX - 95, baseY + 55);
        ctx.bezierCurveTo(
          baseX - 40,
          baseY - 40 + snakeSlide,
          baseX + 35,
          baseY + 70 - snakeSlide,
          baseX + 90,
          baseY - 35
        );
        ctx.stroke();

        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 22;
        ctx.stroke();

        // Snake Head
        ctx.fillStyle = '#10B981';
        ctx.strokeStyle = '#047857';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(baseX + 94, baseY - 42, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Snake Eyes & Tongue
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(baseX + 86, baseY - 50, 7, 0, Math.PI * 2);
        ctx.arc(baseX + 104, baseY - 50, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(baseX + 86, baseY - 50, 3.2, 0, Math.PI * 2);
        ctx.arc(baseX + 104, baseY - 50, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FB7185';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(baseX + 116, baseY - 38);
        ctx.lineTo(baseX + 134, baseY - 34);
        ctx.stroke();
        ctx.restore();
      }

      // Scene 3: Active Custom Characters Marching In (t >= 3.8s)
      const charsProgress = clamp01((t - 3.8) / 1.1);
      if (charsProgress > 0) {
        const list = playersRef.current;
        const spacing = list.length === 2 ? 230 : list.length === 3 ? 195 : 164;
        const startX = W / 2 - ((list.length - 1) * spacing) / 2;
        list.forEach((player, idx) => {
          const stagger = clamp01((t - (3.8 + idx * 0.18)) / 0.65);
          if (stagger <= 0) return;
          const scale = easeOutBack(stagger) * 1.1;
          const bounceY = Math.abs(Math.sin(t * 5.2 + idx)) * -14;
          drawMiniCharacter(ctx, player, startX + idx * spacing, 510, scale, bounceY);
        });
      }

      // Tumbling 3D-Styled Dice (center top-mid 4.6s+)
      const diceAppear = clamp01((t - 4.5) / 0.7);
      if (diceAppear > 0) {
        ctx.save();
        const dScale = easeOutBack(diceAppear);
        ctx.translate(W / 2, 345 + Math.sin(t * 4) * 6);
        ctx.rotate(Math.sin(t * 5) * 0.16 * (1 - clamp01((t - 5.6) / 0.8)));
        ctx.scale(dScale, dScale);
        // 3D extruded shadow side
        ctx.fillStyle = '#CBD5E1';
        drawRoundedRect(ctx, -34, -30, 76, 76, 16);
        ctx.fill();
        // Front face
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 4;
        drawRoundedRect(ctx, -40, -38, 76, 76, 16);
        ctx.fill();
        ctx.stroke();
        // Pips for 6
        ctx.fillStyle = '#0F172A';
        [-20, 12].forEach((px) => {
          [-20, 0, 20].forEach((py) => {
            ctx.beginPath();
            ctx.arc(px, py, 6, 0, Math.PI * 2);
            ctx.fill();
          });
        });
        ctx.restore();
      }

      // Main Kinetic Intro Headline: "WELCOME TO SNAKE AND LEADERS OF SCIENCE"
      const titlePop = easeOutBack(clamp01(t / 0.85));
      ctx.save();
      ctx.translate(W / 2, 162);
      ctx.scale(titlePop, titlePop);

      // Kicker badge text
      ctx.fillStyle = '#FDE047';
      ctx.font = '800 26px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WELCOME TO', 0, -56);

      // Bold 3D extruded headline shadow + white fill
      ctx.font = '900 56px "Outfit", sans-serif';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fillText('SNAKE AND LEADERS OF SCIENCE', 4, 8);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('SNAKE AND LEADERS OF SCIENCE', 0, 2);

      // Sub-caption
      const subAlpha = clamp01((t - 0.9) / 0.6);
      ctx.globalAlpha = subAlpha;
      ctx.fillStyle = '#BAE6FD';
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        `Answer Science Questions · Unlock the 3D Dice · Race to Square ${TOTAL_SQUARES}!`,
        0,
        56
      );
      ctx.restore();

      // Cinematic Letterbox Bars
      ctx.fillStyle = '#060D1A';
      ctx.fillRect(0, 0, W, 34);
      ctx.fillRect(0, H - 34, W, 34);
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      if (isPlayingRef.current) {
        timeRef.current = Math.min(TOTAL_DURATION, timeRef.current + dt);
      }

      renderFrame(timeRef.current);

      uiSyncAccum += dt;
      if (uiSyncAccum >= 0.08) {
        uiSyncAccum = 0;
        setProgressTime(timeRef.current);
      }

      if (timeRef.current >= TOTAL_DURATION && !finishedRef.current) {
        finishedRef.current = true;
        setProgressTime(TOTAL_DURATION);
        isPlayingRef.current = false;
        setIsPlaying(false);
        if (autoAdvanceRef.current) {
          window.setTimeout(() => {
            onCompleteRef.current();
          }, 450);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const formattedCurrent = `0:0${Math.min(8, Math.floor(progressTime))}`;

  return (
    <div className="w-full overflow-hidden rounded-2xl border-2 border-slate-800 bg-slate-950 shadow-2xl">
      {/* Video Frame Header */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2 text-xs text-slate-300">
        <div className="flex items-center gap-2 font-bold">
          <Film className="h-4 w-4 text-amber-400" />
          <span>Intro Video · Welcome to Snake and Leaders of Science</span>
        </div>
        <button
          type="button"
          onClick={() => {
            playClick();
            onComplete();
          }}
          className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap"
        >
          <span>{ctaLabel}</span>
          <SkipForward className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 16:9 Video Canvas Stage */}
      <div className="relative aspect-video w-full bg-slate-950">
        <canvas
          ref={canvasRef}
          className="h-full w-full object-contain"
          aria-label="Intro video: Welcome to Snake and Leaders of Science"
        />
      </div>

      {/* Video Player Controls Bar */}
      <div className="flex items-center gap-3 border-t border-slate-800 bg-slate-900 px-4 py-2.5 text-slate-200">
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isPlaying ? 'Pause intro video' : 'Play intro video'}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-white hover:bg-slate-700 cursor-pointer"
        >
          {isPlaying ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4 fill-current" />
          )}
        </button>

        <button
          type="button"
          onClick={handleReplay}
          aria-label="Replay intro video"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <input
          type="range"
          min={0}
          max={TOTAL_DURATION}
          step={0.05}
          value={progressTime}
          onChange={handleScrub}
          aria-label="Intro video timeline"
          className="h-1.5 flex-1 accent-sky-500 cursor-pointer"
        />

        <span className="font-mono text-xs font-semibold tabular-nums text-slate-300 shrink-0">
          {formattedCurrent} / 0:08
        </span>
      </div>
    </div>
  );
};
