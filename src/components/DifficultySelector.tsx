import React from 'react';
import { ArrowLeft, CheckCircle2, Clock, Play, Shuffle, Users } from 'lucide-react';
import { GRADE_INFO } from '../data/scienceQuestions';
import {
  DifficultySetting,
  GradeLevel,
  Player,
  PlayerCount,
  TimerSeconds,
} from '../types/game';
import { playClick } from '../utils/sound';
import { CartoonCharacter } from './CartoonCharacter';

interface DifficultySelectorProps {
  difficulty: DifficultySetting;
  timerSeconds: TimerSeconds;
  playerCount: PlayerCount;
  players: Player[];
  onSelectDifficulty: (diff: DifficultySetting) => void;
  onSelectTimer: (seconds: TimerSeconds) => void;
  onChangePlayerCount: (count: PlayerCount) => void;
  onStartGame: () => void;
  onBack: () => void;
}

const GRADES: GradeLevel[] = [1, 2, 3, 4, 5, 6];
const TIMER_OPTIONS: TimerSeconds[] = [10, 15, 20, 25, 30, 35];
const PLAYER_COUNT_OPTIONS: PlayerCount[] = [2, 3, 4];

export const DifficultySelector: React.FC<DifficultySelectorProps> = ({
  difficulty,
  timerSeconds,
  playerCount,
  players,
  onSelectDifficulty,
  onSelectTimer,
  onChangePlayerCount,
  onStartGame,
  onBack,
}) => {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
            Step 2 of 2 · Science Level &amp; Timer
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Select Question Difficulty &amp; Timer
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Choose a school grade (or Random Level) and pick how many seconds players have to answer each question.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            playClick();
            onBack();
          }}
          className="flex min-h-[42px] items-center gap-2 self-start whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Edit Characters</span>
        </button>
      </div>

      {/* Grade 1-6 Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GRADES.map((g) => {
          const info = GRADE_INFO[g];
          const isSelected = difficulty === g;
          return (
            <button
              key={g}
              type="button"
              onClick={() => {
                playClick();
                onSelectDifficulty(g);
              }}
              className={`relative flex flex-col items-start rounded-2xl border p-5 text-left transition-all cursor-pointer ${
                isSelected
                  ? 'border-sky-600 bg-white ring-2 ring-sky-600/20 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  style={{ color: info.color }}
                  className="text-xs font-bold uppercase tracking-wider"
                >
                  Level {g} · {info.subtitle}
                </span>
                {isSelected && <CheckCircle2 className="h-5 w-5 text-sky-600 shrink-0" />}
              </div>
              <h2 className="mt-1.5 text-xl font-extrabold text-slate-900">{info.title}</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{info.summary}</p>
            </button>
          );
        })}
      </div>

      {/* Optional Random Level Card */}
      <div className="mt-4">
        <button
          type="button"
          onClick={() => {
            playClick();
            onSelectDifficulty('random');
          }}
          className={`flex w-full flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-5 text-left transition-all cursor-pointer ${
            difficulty === 'random'
              ? 'border-sky-600 bg-sky-50/70 ring-2 ring-sky-600/20 shadow-sm'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Shuffle className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                  Mixed Challenge Mode
                </span>
              </div>
              <h2 className="mt-0.5 text-lg font-extrabold text-slate-900">
                Random Level (Grades 1–6)
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Each turn randomly selects a grade from 1 to 6 so players experience surprises across every difficulty.
              </p>
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-2">
            {difficulty === 'random' ? (
              <span className="flex items-center gap-1.5 text-sm font-bold text-sky-700">
                <CheckCircle2 className="h-5 w-5" />
                Selected
              </span>
            ) : (
              <span className="text-sm font-semibold text-slate-500">Select Mode</span>
            )}
          </div>
        </button>
      </div>

      {/* Answer Timer Selection */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Question Answer Timer
              </h2>
              <p className="text-xs text-slate-500">
                Pick the time limit each player has to answer a science question.
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold text-sky-700 tabular-nums">
            Selected: {timerSeconds} seconds
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
          {TIMER_OPTIONS.map((sec) => {
            const active = timerSeconds === sec;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  playClick();
                  onSelectTimer(sec);
                }}
                className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-sky-600 bg-sky-50 text-sky-900 ring-2 ring-sky-600/20 shadow-xs'
                    : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <span className="font-mono text-base font-extrabold tabular-nums">
                  {sec}s
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  {sec} seconds
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Team Lineup + Player Count + Start Game CTA */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <Users className="h-4 w-4 text-sky-600" />
            <span>Players Playing ({playerCount} Players)</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {PLAYER_COUNT_OPTIONS.map((count) => {
              const active = playerCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => {
                    playClick();
                    onChangePlayerCount(count);
                  }}
                  className={`min-h-[38px] whitespace-nowrap rounded-xl border px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {count} Players
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex flex-wrap items-center gap-4">
            {players.map((p) => (
              <div key={p.id} className="flex items-center gap-2">
                <div
                  style={{ borderColor: p.accentColor }}
                  className="flex h-10 w-10 items-center justify-center rounded-full border-2 bg-slate-50"
                >
                  <CartoonCharacter config={p.character} variant="token" className="h-8 w-8" />
                </div>
                <div className="text-xs">
                  <div className="font-bold text-slate-900">{p.name.trim() || `Player ${p.id}`}</div>
                  <div className="text-slate-500 capitalize">{p.character.gender}</div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              playClick();
              onStartGame();
            }}
            className="flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-7 py-3 text-base font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] cursor-pointer"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Start Game</span>
          </button>
        </div>
      </div>
    </div>
  );
};
