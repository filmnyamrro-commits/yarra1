import React from 'react';
import { Award, BookOpen, Dices, HelpCircle, Users, X } from 'lucide-react';
import { TOTAL_SQUARES } from '../data/boardConfig';
import { playClick } from '../utils/sound';

interface InstructionsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InstructionsModal: React.FC<InstructionsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="instructions-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl animate-pop-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <HelpCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 id="instructions-title" className="text-xl font-extrabold text-slate-900">
                How to Play
              </h2>
              <p className="text-xs text-slate-500">
                YARRA SCIENCE SNAKES OF LEADERS
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playClick();
              onClose();
            }}
            aria-label="Close instructions"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Users className="h-4 w-4 text-sky-600" />
              <span>1. Two to Four Players</span>
            </div>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Choose 2, 3, or 4 players to compete on the same board! Players take turns in order to answer science questions and race to square {TOTAL_SQUARES}.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <BookOpen className="h-4 w-4 text-emerald-600" />
              <span>2. Answer to Unlock Dice</span>
            </div>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              On your turn, answer a science question before the chosen timer (10–35 seconds) runs out. A correct answer unlocks the 3D dice so you can roll! A wrong answer or timeout ends your turn.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Dices className="h-4 w-4 text-amber-600" />
              <span>3. Ladders Up, Snakes Down</span>
            </div>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Roll 1 to 6 and watch your character hop forward. Land at the base of a ladder to climb up, or on a snake’s head to slide down!
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Award className="h-4 w-4 text-rose-600" />
              <span>4. Exact Roll Wins</span>
            </div>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              The first player to land on square {TOTAL_SQUARES} wins! You must roll the exact number needed—if your roll is too high, you stay on your current square.
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => {
              playClick();
              onClose();
            }}
            className="min-h-[44px] rounded-xl bg-sky-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-sky-700 cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
