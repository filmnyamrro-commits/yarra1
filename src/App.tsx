import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Dices,
  Film,
  HelpCircle,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CartoonCharacter } from './components/CartoonCharacter';
import { CharacterCustomizer } from './components/CharacterCustomizer';
import { DifficultySelector } from './components/DifficultySelector';
import { GameBoard3D } from './components/GameBoard3D';
import { InstructionsModal } from './components/InstructionsModal';
import { IntroVideo } from './components/IntroVideo';
import { QuestionCard } from './components/QuestionCard';
import { ScoreboardPanel } from './components/ScoreboardPanel';
import { VictoryScreen } from './components/VictoryScreen';
import { BOARD_CONNECTIONS, INITIAL_PLAYERS, TOTAL_SQUARES } from './data/boardConfig';
import { GRADE_INFO, SCIENCE_QUESTIONS } from './data/scienceQuestions';
import {
  DifficultySetting,
  GameScreen,
  GradeLevel,
  Player,
  PlayerCount,
  ScienceQuestion,
  TimerSeconds,
  TurnPhase,
} from './types/game';
import {
  playClick,
  playCorrect,
  playDiceRoll,
  playHop,
  playLadderClimb,
  playSnakeSlide,
  playTick,
  playVictory,
  playWrong,
  setMusicMuted,
  setSoundMuted,
  startBackgroundMusic,
  stopBackgroundMusic,
} from './utils/sound';

const USED_QUESTIONS_STORAGE_KEY = 'yarra_used_question_ids_v1';
const ALL_GRADES: GradeLevel[] = [1, 2, 3, 4, 5, 6];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function shuffleQuestionOptions(
  question: ScienceQuestion,
  targetCorrectIndex: 0 | 1 | 2 | 3
): ScienceQuestion {
  const correctText = question.options[question.correctIndex];
  const wrongOptions = shuffleArray(
    question.options.filter((_, idx) => idx !== question.correctIndex)
  );
  const reordered: string[] = [];
  let wrongCursor = 0;
  for (let i = 0; i < 4; i++) {
    if (i === targetCorrectIndex) {
      reordered.push(correctText);
    } else {
      reordered.push(wrongOptions[wrongCursor++]);
    }
  }
  return {
    ...question,
    options: reordered as [string, string, string, string],
    correctIndex: targetCorrectIndex,
  };
}

function loadUsedQuestionIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(USED_QUESTIONS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    const validIds = new Set(SCIENCE_QUESTIONS.map((q) => q.id));
    return new Set(parsed.filter((id): id is string => typeof id === 'string' && validIds.has(id)));
  } catch {
    return new Set();
  }
}

function saveUsedQuestionIds(ids: Set<string>): void {
  try {
    window.localStorage.setItem(USED_QUESTIONS_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

export function App() {
  const [screen, setScreen] = useState<GameScreen>('welcome');
  const [players, setPlayers] = useState<Player[]>(INITIAL_PLAYERS);
  const [playerCount, setPlayerCount] = useState<PlayerCount>(4);
  const [difficulty, setDifficulty] = useState<DifficultySetting>(3);
  const [timerSeconds, setTimerSeconds] = useState<TimerSeconds>(20);
  const [soundOn, setSoundOn] = useState(true);
  const [songOn, setSongOn] = useState(true);
  const [showInstructions, setShowInstructions] = useState(false);
  const [showWelcomeVideo, setShowWelcomeVideo] = useState(false);

  // Active game state
  const [currentTurnIdx, setCurrentTurnIdx] = useState(0);
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('answering');
  const [timeLeft, setTimeLeft] = useState<number>(20);
  const [isTimedOut, setIsTimedOut] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<ScienceQuestion>(
    SCIENCE_QUESTIONS[0]
  );
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [diceValue, setDiceValue] = useState<number | null>(null);
  const [spinNonce, setSpinNonce] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showMatchIntro, setShowMatchIntro] = useState(false);
  const [winner, setWinner] = useState<Player | null>(null);
  const [boardEvent, setBoardEvent] = useState<{
    text: string;
    type: 'ladder' | 'snake' | 'exact' | 'info';
  } | null>(null);

  const usedQuestionIdsRef = useRef<Set<string> | null>(null);
  const questionDecksRef = useRef<Map<GradeLevel, ScienceQuestion[]>>(new Map());
  const gradeDeckRef = useRef<GradeLevel[]>([]);
  const recentQuestionIdsRef = useRef<string[]>([]);
  const correctSlotDeckRef = useRef<(0 | 1 | 2 | 3)[]>([]);
  const lastCorrectSlotRef = useRef<number>(-1);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => {
      clearAllTimers();
      stopBackgroundMusic();
    };
  }, [clearAllTimers]);

  // Unlock Web Audio and start the looping background song on first user interaction
  useEffect(() => {
    if (!soundOn || !songOn) return;

    const unlockSong = () => {
      startBackgroundMusic();
    };

    window.addEventListener('pointerdown', unlockSong, { passive: true });
    window.addEventListener('keydown', unlockSong, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockSong);
      window.removeEventListener('keydown', unlockSong);
    };
  }, [soundOn, songOn]);

  const toggleMute = () => {
    const nextSoundOn = !soundOn;
    setSoundOn(nextSoundOn);
    setSoundMuted(!nextSoundOn);
    if (nextSoundOn) {
      playClick();
    }
  };

  const toggleSong = () => {
    if (!soundOn) {
      setSoundOn(true);
      setSoundMuted(false);
      setSongOn(true);
      setMusicMuted(false);
      playClick();
      return;
    }
    const nextSongOn = !songOn;
    setSongOn(nextSongOn);
    setMusicMuted(!nextSongOn);
    playClick();
  };

  const drawNextQuestion = useCallback((diff: DifficultySetting): ScienceQuestion => {
    if (!usedQuestionIdsRef.current) {
      usedQuestionIdsRef.current = loadUsedQuestionIds();
    }
    const usedIds = usedQuestionIdsRef.current;

    let targetGrade: GradeLevel;
    if (diff === 'random') {
      if (gradeDeckRef.current.length === 0) {
        // Prioritize grades that still have unseen questions
        const gradesWithUnused = ALL_GRADES.filter((g) =>
          SCIENCE_QUESTIONS.some((q) => q.grade === g && !usedIds.has(q.id))
        );
        gradeDeckRef.current = shuffleArray(
          gradesWithUnused.length > 0 ? gradesWithUnused : ALL_GRADES
        );
      }
      targetGrade = gradeDeckRef.current.pop()!;
    } else {
      targetGrade = diff;
    }

    let deck = questionDecksRef.current.get(targetGrade) ?? [];
    if (deck.length === 0) {
      const pool = SCIENCE_QUESTIONS.filter((q) => q.grade === targetGrade);
      let unused = pool.filter((q) => !usedIds.has(q.id));

      if (unused.length === 0) {
        // All 50 questions in this grade have been seen; reset only this grade
        pool.forEach((q) => usedIds.delete(q.id));
        unused = pool;
      }

      // Shuffle and push any recently asked IDs toward the back so they never repeat back-to-back
      const recentSet = new Set(recentQuestionIdsRef.current);
      const nonRecent = shuffleArray(unused.filter((q) => !recentSet.has(q.id)));
      const recent = shuffleArray(unused.filter((q) => recentSet.has(q.id)));
      deck = [...recent, ...nonRecent]; // pop() draws from end, so nonRecent comes out first
      questionDecksRef.current.set(targetGrade, deck);
    }

    const picked = deck.pop()!;
    questionDecksRef.current.set(targetGrade, deck);
    usedIds.add(picked.id);
    saveUsedQuestionIds(usedIds);

    recentQuestionIdsRef.current = [
      ...recentQuestionIdsRef.current.slice(-14),
      picked.id,
    ];

    if (correctSlotDeckRef.current.length === 0) {
      let nextSlots = shuffleArray<0 | 1 | 2 | 3>([0, 1, 2, 3]);
      if (nextSlots[nextSlots.length - 1] === lastCorrectSlotRef.current) {
        [nextSlots[0], nextSlots[nextSlots.length - 1]] = [
          nextSlots[nextSlots.length - 1],
          nextSlots[0],
        ];
      }
      correctSlotDeckRef.current = nextSlots;
    }

    const targetSlot = correctSlotDeckRef.current.pop()!;
    lastCorrectSlotRef.current = targetSlot;
    return shuffleQuestionOptions(picked, targetSlot);
  }, []);

  // Question answer countdown timer (waits until match intro finishes)
  useEffect(() => {
    if (screen !== 'playing' || turnPhase !== 'answering' || isPaused || showMatchIntro) return;

    const intervalId = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          return 0;
        }
        const next = prev - 1;
        if (next <= 5 && next > 0) {
          playTick();
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [screen, turnPhase, isPaused, showMatchIntro]);

  // Handle timeout when countdown reaches 0
  useEffect(() => {
    if (
      screen === 'playing' &&
      turnPhase === 'answering' &&
      timeLeft === 0 &&
      !isTimedOut
    ) {
      playWrong();
      setIsTimedOut(true);
      setTurnPhase('answered_wrong');
      setPlayers((prev) =>
        prev.map((p, idx) =>
          idx === currentTurnIdx
            ? { ...p, wrongCount: p.wrongCount + 1 }
            : p
        )
      );
    }
  }, [screen, turnPhase, timeLeft, isTimedOut, currentTurnIdx]);

  const startFreshMatch = useCallback(
    (diffToUse: DifficultySetting) => {
      clearAllTimers();
      setPlayers((prev) =>
        prev.map((p) => ({
          ...p,
          position: 1,
          correctCount: 0,
          wrongCount: 0,
        }))
      );
      setCurrentTurnIdx(0);
      setTurnPhase('answering');
      setTimeLeft(timerSeconds);
      setIsTimedOut(false);
      setSelectedOption(null);
      setDiceValue(null);
      setBoardEvent(null);
      setWinner(null);
      setIsPaused(false);
      setShowMatchIntro(true);
      setCurrentQuestion(drawNextQuestion(diffToUse));
      setScreen('playing');
    },
    [clearAllTimers, drawNextQuestion, timerSeconds]
  );

  const advanceTurn = useCallback(
    (nextPlayerIdx?: number) => {
      setCurrentTurnIdx((prev) =>
        nextPlayerIdx !== undefined ? nextPlayerIdx : (prev + 1) % playerCount
      );
      setTurnPhase('answering');
      setTimeLeft(timerSeconds);
      setIsTimedOut(false);
      setSelectedOption(null);
      setBoardEvent(null);
      setCurrentQuestion(drawNextQuestion(difficulty));
    },
    [difficulty, drawNextQuestion, playerCount, timerSeconds]
  );

  const handleSelectAnswer = (optionIdx: number) => {
    if (turnPhase !== 'answering' || isPaused) return;
    setSelectedOption(optionIdx);
    setIsTimedOut(false);
    const isCorrect = optionIdx === currentQuestion.correctIndex;

    setPlayers((prev) =>
      prev.map((p, idx) =>
        idx === currentTurnIdx
          ? {
              ...p,
              correctCount: p.correctCount + (isCorrect ? 1 : 0),
              wrongCount: p.wrongCount + (isCorrect ? 0 : 1),
            }
          : p
      )
    );

    if (isCorrect) {
      playCorrect();
      setTurnPhase('answered_correct');
    } else {
      playWrong();
      setTurnPhase('answered_wrong');
    }
  };

  const activePlayers = players.slice(0, playerCount);

  const handleRollDice = () => {
    // Strictly enforce: can ONLY roll after answering correctly
    if (turnPhase !== 'answered_correct' || isPaused) return;

    const roll = Math.floor(Math.random() * 6) + 1;
    setDiceValue(roll);
    setSpinNonce((n) => n + 1);
    setTurnPhase('rolling');
    setBoardEvent(null);
    playDiceRoll();

    const activePlayer = activePlayers[currentTurnIdx] ?? activePlayers[0];
    const startPos = activePlayer.position;
    const rawTarget = startPos + roll;

    scheduleTimer(() => {
      setTurnPhase('moving');

      // Exact winning square rule check
      if (rawTarget > TOTAL_SQUARES) {
        const needed = TOTAL_SQUARES - startPos;
        setBoardEvent({
          text: `Rolled ${roll} — ${activePlayer.name.trim() || `Player ${activePlayer.id}`} needs an exact ${needed} to land on ${TOTAL_SQUARES}!`,
          type: 'exact',
        });
        scheduleTimer(() => {
          advanceTurn();
        }, 1600);
        return;
      }

      // Smooth step-by-step hopping
      const stepMs = 230;
      for (let step = 1; step <= roll; step++) {
        scheduleTimer(() => {
          const nextSq = startPos + step;
          playHop(step);
          setPlayers((prev) =>
            prev.map((p, idx) =>
              idx === currentTurnIdx ? { ...p, position: nextSq } : p
            )
          );
        }, step * stepMs);
      }

      const afterHopsDelay = roll * stepMs + 280;
      scheduleTimer(() => {
        if (rawTarget === TOTAL_SQUARES) {
          playVictory();
          const finalPlayers = activePlayers.map((p, idx) =>
            idx === currentTurnIdx ? { ...p, position: TOTAL_SQUARES } : p
          );
          setPlayers((prev) =>
            prev.map((p, idx) =>
              idx === currentTurnIdx ? { ...p, position: TOTAL_SQUARES } : p
            )
          );
          setWinner(finalPlayers[currentTurnIdx]);
          setScreen('victory');
          return;
        }

        const connection = BOARD_CONNECTIONS.find((c) => c.from === rawTarget);
        if (connection) {
          if (connection.type === 'ladder') {
            playLadderClimb();
            setBoardEvent({
              text: `${connection.label}! Climb ladder from ${connection.from} to ${connection.to}!`,
              type: 'ladder',
            });
          } else {
            playSnakeSlide();
            setBoardEvent({
              text: `${connection.label}! Slide down snake from ${connection.from} to ${connection.to}.`,
              type: 'snake',
            });
          }

          scheduleTimer(() => {
            setPlayers((prev) =>
              prev.map((p, idx) =>
                idx === currentTurnIdx ? { ...p, position: connection.to } : p
              )
            );
            scheduleTimer(() => {
              advanceTurn();
            }, 950);
          }, 360);
        } else {
          scheduleTimer(() => {
            advanceTurn();
          }, 420);
        }
      }, afterHopsDelay);
    }, 950);
  };

  const handleRestartGame = () => {
    playClick();
    clearAllTimers();
    startFreshMatch(difficulty);
  };

  const handleChangePlayerCount = (count: PlayerCount) => {
    setPlayerCount(count);
    setCurrentTurnIdx((prev) => (prev < count ? prev : 0));
  };

  const activePlayer = activePlayers[currentTurnIdx] ?? activePlayers[0];
  const difficultyLabel =
    difficulty === 'random'
      ? 'Random (Grades 1–6)'
      : GRADE_INFO[difficulty].title;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] text-slate-900">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Zone 1: Brand Title */}
          <button
            type="button"
            onClick={() => {
              playClick();
              clearAllTimers();
              setIsPaused(false);
              setScreen('welcome');
            }}
            className="text-left font-display text-sm sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            YARRA SCIENCE SNAKES OF LEADERS
          </button>

          {/* Zone 2: Concise Navigation & Controls */}
          <nav className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => {
                playClick();
                setShowInstructions(true);
              }}
              className="flex items-center gap-1.5 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HelpCircle className="h-4 w-4 text-sky-600" />
              <span>Instructions</span>
            </button>

            <button
              type="button"
              onClick={toggleSong}
              aria-label={songOn && soundOn ? 'Turn song off' : 'Turn song on'}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                songOn && soundOn
                  ? 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
                  : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
              }`}
            >
              <Music className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{songOn && soundOn ? 'Song On' : 'Song Off'}</span>
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={soundOn ? 'Mute all audio' : 'Unmute audio'}
              aria-pressed={!soundOn}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                soundOn
                  ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  : 'border-rose-300 bg-rose-600 text-white hover:bg-rose-700'
              }`}
            >
              {soundOn ? (
                <Volume2 className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-white" />
              )}
              <span>{soundOn ? 'Mute' : 'Muted'}</span>
            </button>

            {screen === 'playing' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setIsPaused((p) => !p);
                  }}
                  className="flex items-center gap-1.5 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isPaused ? (
                    <Play className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Pause className="h-4 w-4 text-amber-600" />
                  )}
                  <span>{isPaused ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestartGame}
                  className="flex items-center gap-1.5 hover:text-rose-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span className="hidden sm:inline">Restart</span>
                </button>
              </>
            )}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            {screen === 'welcome' ? (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setScreen('customize');
                }}
                className="min-h-[38px] whitespace-nowrap rounded-xl bg-sky-600 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-sky-700 cursor-pointer"
              >
                Start Game
              </button>
            ) : (
              <span className="hidden md:inline-block text-xs font-semibold text-slate-500 whitespace-nowrap">
                {difficultyLabel} · {timerSeconds}s Timer
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* WELCOME SCREEN */}
        {screen === 'welcome' && (
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-xs">
              <div className="lg:col-span-7">
                <p className="text-sm sm:text-base font-extrabold text-emerald-700">
                  Welcome to Snake and Leaders of Science!
                </p>
                <p className="mt-1 text-xs font-bold uppercase tracking-wider text-sky-700">
                  2–4 Player Educational Board Game · Grades 1–6 Science
                </p>
                <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl leading-[1.1] text-balance">
                  YARRA SCIENCE SNAKES OF LEADERS
                </h1>
                <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-2xl">
                  Welcome to Snake and Leaders of Science! Play with 2 to 4 customizable characters and race to square {TOTAL_SQUARES}. Answer science questions correctly to unlock the 3D dice on the board, climb ladders, dodge sneaky snakes, and learn along the way.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setScreen('customize');
                    }}
                    className="flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-7 py-3 text-base font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] cursor-pointer"
                  >
                    <Play className="h-5 w-5 fill-current" />
                    <span>Start Game</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setShowWelcomeVideo(true);
                    }}
                    className="flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-xl border border-sky-200 bg-sky-50 px-5 py-3 text-sm font-bold text-sky-800 hover:bg-sky-100 cursor-pointer"
                  >
                    <Film className="h-4 w-4 text-sky-600" />
                    <span>Watch Intro Video</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setShowInstructions(true);
                    }}
                    className="flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <BookOpen className="h-4 w-4 text-sky-600" />
                    <span>Game Instructions</span>
                  </button>
                </div>

                {/* Key Highlights Strip */}
                <div className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                      <Users className="h-4 w-4 text-sky-600" />
                      <span>2–4 Custom Players</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Pick 2, 3, or 4 players with custom hair, outfits, glasses, hats &amp; shoes.
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                      <Sparkles className="h-4 w-4 text-emerald-600" />
                      <span>300 Science Questions</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Grades 1–6 plus Random Level mode across 12 science topics.
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                      <Dices className="h-4 w-4 text-amber-600" />
                      <span>Answer to Roll</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Correct answers unlock the 3D dice on the board; exact roll wins!
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Showcase: Active 2-4 Cartoon Scientists */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-sky-50/60 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-sky-800">
                    Players ({playerCount})
                  </span>
                  <div className="flex items-center gap-1 rounded-lg border border-sky-200 bg-white p-0.5">
                    {([2, 3, 4] as PlayerCount[]).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => {
                          playClick();
                          handleChangePlayerCount(cnt);
                        }}
                        className={`rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors ${
                          playerCount === cnt
                            ? 'bg-sky-600 text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {cnt}P
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {activePlayers.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-3 text-center"
                    >
                      <CartoonCharacter
                        config={p.character}
                        variant="full"
                        mood="happy"
                        className="h-28 w-24"
                      />
                      <div className="mt-1 text-xs font-bold text-slate-900">{p.name}</div>
                      <div className="text-[11px] text-slate-500 capitalize">
                        Player {p.id} · {p.character.gender}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CHARACTER CUSTOMIZATION SCREEN */}
        {screen === 'customize' && (
          <CharacterCustomizer
            players={players}
            playerCount={playerCount}
            onChangePlayerCount={handleChangePlayerCount}
            onUpdatePlayers={setPlayers}
            onBack={() => setScreen('welcome')}
            onContinue={() => setScreen('difficulty')}
          />
        )}

        {/* DIFFICULTY SELECTION SCREEN */}
        {screen === 'difficulty' && (
          <DifficultySelector
            difficulty={difficulty}
            timerSeconds={timerSeconds}
            playerCount={playerCount}
            players={activePlayers}
            onSelectDifficulty={setDifficulty}
            onSelectTimer={setTimerSeconds}
            onChangePlayerCount={handleChangePlayerCount}
            onBack={() => setScreen('customize')}
            onStartGame={() => startFreshMatch(difficulty)}
          />
        )}

        {/* ACTIVE GAMEPLAY SCREEN */}
        {screen === 'playing' && (
          <div className="relative mx-auto max-w-7xl px-3 py-4 sm:px-6 lg:py-6">
            {/* Responsive 2-Zone Arena */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
              {/* Left Zone: Interactive 3D Snakes & Ladders Board */}
              <div className="lg:col-span-7">
                <GameBoard3D
                  players={activePlayers}
                  activePlayerId={activePlayer.id}
                  boardEvent={boardEvent}
                  diceValue={diceValue}
                  spinNonce={spinNonce}
                  canRollDice={turnPhase === 'answered_correct' && !isPaused}
                  isDiceRolling={turnPhase === 'rolling'}
                  isDiceMoving={turnPhase === 'moving'}
                  onRollDice={handleRollDice}
                />
              </div>

              {/* Right Zone: Question Card & Scoreboard */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                <QuestionCard
                  activePlayer={activePlayer}
                  question={currentQuestion}
                  selectedOptionIndex={selectedOption}
                  turnPhase={turnPhase}
                  timeLeft={timeLeft}
                  timerSeconds={timerSeconds}
                  isTimedOut={isTimedOut}
                  onSelectAnswer={handleSelectAnswer}
                  onNextTurnAfterWrong={() => {
                    playClick();
                    advanceTurn();
                  }}
                />

                <ScoreboardPanel
                  players={activePlayers}
                  activePlayerId={activePlayer.id}
                />
              </div>
            </div>

            {/* Match Start Intro Video */}
            {showMatchIntro && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
                role="dialog"
                aria-modal="true"
                aria-label="Welcome to Snake and Leaders of Science intro video"
              >
                <div className="w-full max-w-4xl animate-pop-in">
                  <IntroVideo
                    players={activePlayers}
                    onComplete={() => setShowMatchIntro(false)}
                    autoAdvanceOnEnd
                    ctaLabel="Skip Intro & Play"
                  />
                </div>
              </div>
            )}

            {/* Pause Overlay */}
            {isPaused && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="pause-title"
              >
                <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl animate-pop-in">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                    <Pause className="h-6 w-6" />
                  </div>
                  <h2 id="pause-title" className="mt-3 text-2xl font-extrabold text-slate-900">
                    Game Paused
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">
                    Take a quick break! Resume whenever all {playerCount} players are ready.
                  </p>
                  <div className="mt-6 flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setIsPaused(false);
                      }}
                      className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>Resume Game</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRestartGame}
                      className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Restart Match</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VICTORY SCREEN */}
        {screen === 'victory' && winner && (
          <VictoryScreen
            winner={winner}
            players={activePlayers}
            onPlayAgain={() => startFreshMatch(difficulty)}
            onCustomizeAgain={() => {
              clearAllTimers();
              setScreen('customize');
            }}
          />
        )}
      </main>

      {/* Welcome Screen Intro Video Modal */}
      {showWelcomeVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Welcome to Snake and Leaders of Science intro video"
        >
          <div className="w-full max-w-4xl animate-pop-in">
            <IntroVideo
              players={activePlayers}
              onComplete={() => setShowWelcomeVideo(false)}
              autoAdvanceOnEnd={false}
              ctaLabel="Close Video"
            />
          </div>
        </div>
      )}

      {/* Instructions Modal */}
      <InstructionsModal
        isOpen={showInstructions}
        onClose={() => setShowInstructions(false)}
      />

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-3 px-4 text-center text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Award className="h-3.5 w-3.5 text-amber-600" />
          YARRA SCIENCE SNAKES OF LEADERS · 2–4 Player Educational Edition
        </span>
      </footer>
    </div>
  );
}

export default App;
