import React, { useState } from 'react';
import { ArrowRight, Shuffle, Sparkles, Users } from 'lucide-react';
import {
  BACKPACK_OPTIONS,
  GLASSES_OPTIONS,
  HAIR_COLORS,
  HAIR_STYLES,
  HAT_OPTIONS,
  OUTFIT_COLORS,
  OUTFIT_STYLES,
  SHOE_OPTIONS,
  SKIN_TONES,
} from '../data/boardConfig';
import { CharacterConfig, Gender, Player, PlayerCount } from '../types/game';
import { playClick } from '../utils/sound';
import { CartoonCharacter } from './CartoonCharacter';
import { CharacterPreview3D } from './CharacterPreview3D';

interface CharacterCustomizerProps {
  players: Player[];
  playerCount: PlayerCount;
  onChangePlayerCount: (count: PlayerCount) => void;
  onUpdatePlayers: (players: Player[]) => void;
  onContinue: () => void;
  onBack: () => void;
}

const PLAYER_COUNT_OPTIONS: PlayerCount[] = [2, 3, 4];

export const CharacterCustomizer: React.FC<CharacterCustomizerProps> = ({
  players,
  playerCount,
  onChangePlayerCount,
  onUpdatePlayers,
  onContinue,
  onBack,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const safeSelectedIdx = selectedIdx < playerCount ? selectedIdx : 0;
  const visiblePlayers = players.slice(0, playerCount);
  const activePlayer = visiblePlayers[safeSelectedIdx];

  const updateActiveCharacter = (patch: Partial<CharacterConfig>) => {
    const next = players.map((p, idx) =>
      idx === safeSelectedIdx
        ? { ...p, character: { ...p.character, ...patch } }
        : p
    );
    onUpdatePlayers(next);
  };

  const handleNameChange = (name: string) => {
    const next = players.map((p, idx) =>
      idx === safeSelectedIdx ? { ...p, name } : p
    );
    onUpdatePlayers(next);
  };

  const handleGenderChange = (targetGender: Gender) => {
    if (activePlayer.character.gender === targetGender) return;
    playClick();

    const nextHair =
      targetGender === 'girl' &&
      (activePlayer.character.hairStyle === 'short' ||
        activePlayer.character.hairStyle === 'spiky')
        ? 'pigtails'
        : targetGender === 'boy' &&
          (activePlayer.character.hairStyle === 'pigtails' ||
            activePlayer.character.hairStyle === 'buns')
        ? 'spiky'
        : activePlayer.character.hairStyle;

    updateActiveCharacter({
      gender: targetGender,
      hairStyle: nextHair,
    });
  };

  const handleRandomize = () => {
    playClick();
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const girlHairs = HAIR_STYLES.filter((h) => ['wavy', 'pigtails', 'buns', 'bob', 'curly'].includes(h.id));
    const boyHairs = HAIR_STYLES.filter((h) => ['spiky', 'sidepart', 'short', 'curly'].includes(h.id));
    const hairPool = activePlayer.character.gender === 'girl' ? girlHairs : boyHairs;

    updateActiveCharacter({
      skinTone: pick(SKIN_TONES).hex,
      hairStyle: pick(hairPool).id,
      hairColor: pick(HAIR_COLORS).hex,
      outfitStyle: pick(OUTFIT_STYLES).id,
      outfitColor: pick(OUTFIT_COLORS).hex,
      glasses: pick(GLASSES_OPTIONS).id,
      hat: pick(HAT_OPTIONS).id,
      backpack: pick(BACKPACK_OPTIONS).id,
      shoes: pick(SHOE_OPTIONS).id,
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      {/* Header & Player Selector Tabs */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
            Step 1 of 2 · Team Setup
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Choose Players &amp; Customize Scientists
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pick how many players are playing (2 to 4) and customize each scientist below.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playClick();
              onBack();
            }}
            className="min-h-[42px] whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => {
              playClick();
              onContinue();
            }}
            className="flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-xl bg-sky-600 px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-sky-700 cursor-pointer"
          >
            <span>Choose Difficulty</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Number of Players Selector (2 to 4) */}
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">Number of Players</h2>
            <p className="text-xs text-slate-500">
              Choose between 2, 3, or 4 players for this match.
            </p>
          </div>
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
                  if (selectedIdx >= count) {
                    setSelectedIdx(0);
                  }
                }}
                className={`min-h-[42px] whitespace-nowrap rounded-xl border px-4 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  active
                    ? 'border-sky-600 bg-sky-600 text-white shadow-xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {count} Players
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Player Slot Tabs */}
      <div
        className={`mb-6 grid grid-cols-2 gap-3 ${
          playerCount === 2
            ? 'sm:grid-cols-2'
            : playerCount === 3
            ? 'sm:grid-cols-3'
            : 'sm:grid-cols-4'
        }`}
      >
        {visiblePlayers.map((p, idx) => {
          const isSelected = idx === safeSelectedIdx;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                playClick();
                setSelectedIdx(idx);
              }}
              className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                isSelected
                  ? 'border-sky-600 bg-white ring-2 ring-sky-600/20 shadow-sm'
                  : 'border-slate-200 bg-white/80 hover:bg-white'
              }`}
            >
              <div
                style={{ borderColor: p.accentColor }}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 bg-slate-50"
              >
                <CartoonCharacter config={p.character} variant="token" className="h-10 w-10" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-500">
                  Player {p.id} · {p.character.gender === 'girl' ? 'Girl' : 'Boy'}
                </div>
                <div className="truncate text-sm font-bold text-slate-900">
                  {p.name.trim() || `Player ${p.id}`}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Customizer Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Live Preview Stage */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6 flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Live Preview
            </span>
            <button
              type="button"
              onClick={handleRandomize}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Randomize</span>
            </button>
          </div>

          <CharacterPreview3D
            config={activePlayer.character}
            accentColor={activePlayer.accentColor}
            celebrate
            heightClass="h-64"
          />

          <div className="mt-4 w-full">
            <label
              htmlFor="player-name-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Player {activePlayer.id} Name
            </label>
            <input
              id="player-name-input"
              type="text"
              maxLength={16}
              value={activePlayer.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder={`Player ${activePlayer.id}`}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
          </div>

          <div className="mt-4 w-full">
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Character Gender
            </span>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              {(['girl', 'boy'] as Gender[]).map((g) => {
                const active = activePlayer.character.gender === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleGenderChange(g)}
                    className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-bold capitalize transition-all cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Appearance Options */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
          {/* Skin Tone & Hair Color */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-2.5">Skin Tone</h2>
              <div className="flex flex-wrap gap-2.5">
                {SKIN_TONES.map((tone) => {
                  const active = activePlayer.character.skinTone === tone.hex;
                  return (
                    <button
                      key={tone.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        updateActiveCharacter({ skinTone: tone.hex });
                      }}
                      title={tone.label}
                      aria-label={`Skin tone ${tone.label}`}
                      style={{ backgroundColor: tone.hex }}
                      className={`h-10 w-10 rounded-full border-2 transition-transform cursor-pointer ${
                        active
                          ? 'scale-110 border-slate-900 ring-2 ring-sky-500 ring-offset-2'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-2.5">Hair Color</h2>
              <div className="flex flex-wrap gap-2.5">
                {HAIR_COLORS.map((hc) => {
                  const active = activePlayer.character.hairColor === hc.hex;
                  return (
                    <button
                      key={hc.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        updateActiveCharacter({ hairColor: hc.hex });
                      }}
                      title={hc.label}
                      aria-label={`Hair color ${hc.label}`}
                      style={{ backgroundColor: hc.hex }}
                      className={`h-10 w-10 rounded-full border-2 transition-transform cursor-pointer ${
                        active
                          ? 'scale-110 border-slate-900 ring-2 ring-sky-500 ring-offset-2'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Hairstyle */}
          <div>
            <h2 className="text-sm font-bold text-slate-900 mb-2.5">Hairstyle</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {HAIR_STYLES.map((style) => {
                const active = activePlayer.character.hairStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => {
                      playClick();
                      updateActiveCharacter({ hairStyle: style.id });
                    }}
                    className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-sky-600 bg-sky-50 text-sky-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {style.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clothing & Outfit Color */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <h2 className="text-sm font-bold text-slate-900 mb-2.5">Outfit Style</h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {OUTFIT_STYLES.map((outfit) => {
                  const active = activePlayer.character.outfitStyle === outfit.id;
                  return (
                    <button
                      key={outfit.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        updateActiveCharacter({ outfitStyle: outfit.id });
                      }}
                      className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-sky-600 bg-sky-50 text-sky-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {outfit.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-5">
              <h2 className="text-sm font-bold text-slate-900 mb-2.5">Outfit Color</h2>
              <div className="flex flex-wrap gap-2.5">
                {OUTFIT_COLORS.map((oc) => {
                  const active = activePlayer.character.outfitColor === oc.hex;
                  return (
                    <button
                      key={oc.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        updateActiveCharacter({ outfitColor: oc.hex });
                      }}
                      title={oc.label}
                      aria-label={`Outfit color ${oc.label}`}
                      style={{ backgroundColor: oc.hex }}
                      className={`h-10 w-10 rounded-full border-2 transition-transform cursor-pointer ${
                        active
                          ? 'scale-110 border-slate-900 ring-2 ring-sky-500 ring-offset-2'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Accessories Grid */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-2">Glasses</h2>
              <div className="grid grid-cols-2 gap-2">
                {GLASSES_OPTIONS.map((opt) => {
                  const active = activePlayer.character.glasses === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        updateActiveCharacter({ glasses: opt.id });
                      }}
                      className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-sky-600 bg-sky-50 text-sky-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-2">Hats &amp; Headwear</h2>
              <div className="grid grid-cols-3 gap-2">
                {HAT_OPTIONS.map((opt) => {
                  const active = activePlayer.character.hat === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        updateActiveCharacter({ hat: opt.id });
                      }}
                      className={`min-h-[40px] rounded-xl border px-2 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-sky-600 bg-sky-50 text-sky-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-2">Backpacks</h2>
              <div className="grid grid-cols-2 gap-2">
                {BACKPACK_OPTIONS.map((opt) => {
                  const active = activePlayer.character.backpack === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        updateActiveCharacter({ backpack: opt.id });
                      }}
                      className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-sky-600 bg-sky-50 text-sky-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-2">Shoes</h2>
              <div className="grid grid-cols-2 gap-2">
                {SHOE_OPTIONS.map((opt) => {
                  const active = activePlayer.character.shoes === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        updateActiveCharacter({ shoes: opt.id });
                      }}
                      className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-sky-600 bg-sky-50 text-sky-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <span>
                Customize all {playerCount} player tabs before continuing to difficulty selection.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                playClick();
                onContinue();
              }}
              className="flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 cursor-pointer"
            >
              <span>Next: Select Difficulty</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
