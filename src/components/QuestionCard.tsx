import React from 'react';
import { ArrowRight, CheckCircle2, Clock, Sparkles, XCircle } from 'lucide-react';
import { Player, ScienceQuestion, TimerSeconds, TurnPhase } from '../types/game';
import { CartoonCharacter } from './CartoonCharacter';

interface QuestionCardProps {
  activePlayer: Player;
  question: ScienceQuestion;
  selectedOptionIndex: number | null;
  turnPhase: TurnPhase;
  timeLeft: number;
  timerSeconds: TimerSeconds;
  isTimedOut: boolean;
  onSelectAnswer: (optionIndex: number) => void;
  onNextTurnAfterWrong: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const QuestionCard: React.FC<QuestionCardProps> = ({
  activePlayer,
  question,
  selectedOptionIndex,
  turnPhase,
  timeLeft,
  timerSeconds,
  isTimedOut,
  onSelectAnswer,
  onNextTurnAfterWrong,
}) => {
  const isAnswered = turnPhase !== 'answering';
  const isCorrect =
    selectedOptionIndex !== null && selectedOptionIndex === question.correctIndex;

  const timerPct = Math.max(0, Math.min(100, (timeLeft / timerSeconds) * 100));
  const isUrgent = !isAnswered && timeLeft <= 5;
  const isWarning = !isAnswered && timeLeft > 5 && timeLeft <= 10;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      {/* Turn Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div
            style={{ borderColor: activePlayer.accentColor }}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 bg-slate-50"
          >
            <CartoonCharacter
              config={activePlayer.character}
              variant="token"
              mood={
                turnPhase === 'answered_correct' || turnPhase === 'moving'
                  ? 'celebrate'
                  : turnPhase === 'answered_wrong'
                  ? 'oops'
                  : 'happy'
              }
              className="h-10 w-10"
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Player {activePlayer.id}&apos;s Turn · Square{' '}
              <span className="font-mono tabular-nums">{activePlayer.position}</span>
            </div>
            <h2 className="truncate text-lg font-extrabold text-slate-900">
              {activePlayer.name.trim() || `Player ${activePlayer.id}`}
            </h2>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="text-xs font-semibold text-sky-700">
            Grade {question.grade}
          </div>
          <div className="text-xs text-slate-500">{question.topic}</div>
        </div>
      </div>

      {/* Countdown Timer Bar */}
      <div className="mt-3.5">
        <div className="flex items-center justify-between text-xs font-bold mb-1.5">
          <span
            className={`inline-flex items-center gap-1.5 ${
              isTimedOut
                ? 'text-rose-700'
                : isUrgent
                ? 'text-rose-600'
                : isWarning
                ? 'text-amber-700'
                : 'text-slate-600'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>
              {isTimedOut
                ? "Time's Up!"
                : isAnswered
                ? 'Answered'
                : isUrgent
                ? 'Hurry!'
                : 'Answer Timer'}
            </span>
          </span>
          <span
            className={`font-mono tabular-nums ${
              isTimedOut || isUrgent
                ? 'text-rose-700 font-extrabold'
                : isWarning
                ? 'text-amber-700 font-extrabold'
                : 'text-slate-700'
            }`}
          >
            {timeLeft}s / {timerSeconds}s
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            style={{ width: `${timerPct}%` }}
            className={`h-full rounded-full transition-all duration-300 ${
              isTimedOut || isUrgent
                ? 'bg-rose-500'
                : isWarning
                ? 'bg-amber-500'
                : 'bg-sky-500'
            }`}
          />
        </div>
      </div>

      {/* Question Text */}
      <div className="mt-4">
        <p className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
          {question.question}
        </p>
      </div>

      {/* 4 Multiple Choice Options (A, B, C, D) */}
      <div className="mt-4 grid grid-cols-1 gap-2.5">
        {question.options.map((optionText, idx) => {
          const isThisSelected = selectedOptionIndex === idx;
          const isThisCorrect = idx === question.correctIndex;

          let buttonClasses =
            'border-slate-200 bg-slate-50/70 text-slate-900 hover:border-sky-400 hover:bg-sky-50/60';
          let badgeClasses = 'bg-white border-slate-300 text-slate-700';

          if (isAnswered) {
            if (isThisCorrect) {
              buttonClasses = 'border-emerald-500 bg-emerald-50 text-emerald-950';
              badgeClasses = 'bg-emerald-600 border-emerald-600 text-white';
            } else if (isThisSelected && !isThisCorrect) {
              buttonClasses = 'border-rose-400 bg-rose-50 text-rose-950';
              badgeClasses = 'bg-rose-600 border-rose-600 text-white';
            } else {
              buttonClasses = 'border-slate-200 bg-slate-50/40 text-slate-500 opacity-75';
              badgeClasses = 'bg-slate-100 border-slate-200 text-slate-400';
            }
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={isAnswered}
              onClick={() => onSelectAnswer(idx)}
              className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border p-3 text-left text-sm sm:text-base font-medium transition-all ${
                isAnswered ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
              } ${buttonClasses}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold ${badgeClasses}`}
                >
                  {OPTION_LETTERS[idx]}
                </span>
                <span className="leading-snug">{optionText}</span>
              </div>

              {isAnswered && isThisCorrect && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-label="Correct option" />
              )}
              {isAnswered && isThisSelected && !isThisCorrect && (
                <XCircle className="h-5 w-5 shrink-0 text-rose-600" aria-label="Incorrect option" />
              )}
            </button>
          );
        })}
      </div>

      {/* Feedback & Explanation */}
      {isAnswered && (
        <div
          className={`mt-4 rounded-xl border p-3.5 animate-pop-in ${
            isCorrect
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : 'border-rose-200 bg-rose-50 text-rose-950'
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-extrabold">
            {isCorrect ? (
              <>
                <Sparkles className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Awesome! That&apos;s correct — click Roll Dice on the board!</span>
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>
                  {isTimedOut ? "Time's up!" : 'Not quite!'} The correct answer is{' '}
                  {OPTION_LETTERS[question.correctIndex]}:{' '}
                  {question.options[question.correctIndex]}.
                </span>
              </>
            )}
          </div>
          <p className="mt-1.5 text-xs sm:text-sm leading-relaxed opacity-90">
            {question.explanation}
          </p>

          {turnPhase === 'answered_wrong' && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={onNextTurnAfterWrong}
                className="flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                <span>Next Player&apos;s Turn</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
