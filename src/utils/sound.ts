// Synthesized gentle Web Audio API sound effects & looping background song (no external files required)

let audioCtx: AudioContext | null = null;
let isMuted = false;
let isMusicMuted = false;

let musicGain: GainNode | null = null;
let musicIntervalId: number | null = null;
let nextNoteTime = 0;
let currentStep = 0;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getContext(): AudioContext | null {
  if (isMuted) return null;
  return ensureAudioContext();
}

function getMusicGain(ctx: AudioContext): GainNode {
  if (!musicGain) {
    musicGain = ctx.createGain();
    musicGain.gain.setValueAtTime(isMuted || isMusicMuted ? 0 : 0.65, ctx.currentTime);
    musicGain.connect(ctx.destination);
  }
  return musicGain;
}

function scheduleMusicTone(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  startTime: number,
  duration: number,
  type: OscillatorType,
  volume: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.016);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(dest);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.03);
}

// 64-step (8-bar) C Major Science Adventure Song
const STEP_SECONDS = 0.24; // ~125 BPM eighth-note grid
const TOTAL_STEPS = 64;

const C3 = 130.81;
const D3 = 146.83;
const F3 = 174.61;
const G3 = 196.0;
const A3 = 220.0;

const C4 = 261.63;
const D4 = 293.66;
const E4 = 329.63;
const F4 = 349.23;
const G4 = 392.0;
const A4 = 440.0;
const B4 = 493.88;
const C5 = 523.25;
const D5 = 587.33;
const E5 = 659.25;
const F5 = 698.46;
const G5 = 783.99;
const A5 = 880.0;

const SONG_MELODY: (number | null)[] = [
  // Bar 1 (C)
  E5, null, G5, null, E5, D5, C5, null,
  // Bar 2 (G)
  D5, null, G5, null, B4, C5, D5, null,
  // Bar 3 (Am)
  E5, null, A5, null, G5, E5, C5, null,
  // Bar 4 (F)
  F5, E5, D5, C5, D5, null, null, null,
  // Bar 5 (C)
  C5, D5, E5, G5, E5, null, C5, null,
  // Bar 6 (F)
  A4, C5, F5, null, E5, D5, C5, null,
  // Bar 7 (G)
  D5, E5, F5, G5, B4, D5, G5, null,
  // Bar 8 (C -> G)
  E5, C5, D5, B4, C5, null, G4, null,
];

const BAR_CHORDS: { bass: number; tones: [number, number, number] }[] = [
  { bass: C3, tones: [C4, E4, G4] }, // Bar 1: C
  { bass: G3, tones: [G4, B4, D5] }, // Bar 2: G
  { bass: A3, tones: [A4, C5, E5] }, // Bar 3: Am
  { bass: F3, tones: [F4, A4, C5] }, // Bar 4: F
  { bass: C3, tones: [C4, E4, G4] }, // Bar 5: C
  { bass: F3, tones: [F4, A4, C5] }, // Bar 6: F
  { bass: G3, tones: [G4, B4, D5] }, // Bar 7: G
  { bass: D3, tones: [G4, B4, D5] }, // Bar 8: G turnaround (starts C3 on beat 1)
];

function scheduleSongStep(ctx: AudioContext, dest: AudioNode, step: number, time: number) {
  const barIdx = Math.floor(step / 8);
  const stepInBar = step % 8;
  const chord = BAR_CHORDS[barIdx];

  // Lead marimba voice
  const melodyFreq = SONG_MELODY[step];
  if (melodyFreq !== null) {
    scheduleMusicTone(ctx, dest, melodyFreq, time, 0.21, 'triangle', 0.052);
    scheduleMusicTone(ctx, dest, melodyFreq * 2, time, 0.12, 'sine', 0.012);
  }

  // Warm bass pulse on beats 1 and 3
  if (stepInBar === 0 || stepInBar === 4) {
    const bassFreq = barIdx === 7 && stepInBar === 0 ? C3 : chord.bass;
    scheduleMusicTone(ctx, dest, bassFreq, time, 0.36, 'sine', 0.068);
  }

  // Gentle chord arpeggio accompaniment on off-beats
  if (stepInBar % 2 === 1) {
    const arpNote = chord.tones[Math.floor(stepInBar / 2) % chord.tones.length];
    scheduleMusicTone(ctx, dest, arpNote, time, 0.16, 'sine', 0.02);
  }
}

export function stopBackgroundMusic() {
  if (musicIntervalId !== null && typeof window !== 'undefined') {
    window.clearInterval(musicIntervalId);
    musicIntervalId = null;
  }
  if (audioCtx && musicGain) {
    musicGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.025);
  }
}

export function startBackgroundMusic() {
  if (isMuted || isMusicMuted || typeof window === 'undefined') return;
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const dest = getMusicGain(ctx);
  dest.gain.setTargetAtTime(0.65, ctx.currentTime, 0.05);

  if (musicIntervalId !== null) return;

  nextNoteTime = ctx.currentTime + 0.06;
  musicIntervalId = window.setInterval(() => {
    if (isMuted || isMusicMuted || !audioCtx || audioCtx.state !== 'running') {
      return;
    }
    const mg = getMusicGain(audioCtx);
    while (nextNoteTime < audioCtx.currentTime + 0.24) {
      scheduleSongStep(audioCtx, mg, currentStep, nextNoteTime);
      nextNoteTime += STEP_SECONDS;
      currentStep = (currentStep + 1) % TOTAL_STEPS;
    }
  }, 90);
}

export function setSoundMuted(muted: boolean) {
  isMuted = muted;
  if (muted) {
    stopBackgroundMusic();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  } else if (!isMusicMuted) {
    startBackgroundMusic();
  }
}

export function setMusicMuted(muted: boolean) {
  isMusicMuted = muted;
  if (muted || isMuted) {
    stopBackgroundMusic();
  } else {
    startBackgroundMusic();
  }
}

function duckBackgroundMusic(durationSec = 0.75) {
  if (isMuted || isMusicMuted || !audioCtx || !musicGain) return;
  const now = audioCtx.currentTime;
  musicGain.gain.cancelScheduledValues(now);
  musicGain.gain.setTargetAtTime(0.16, now, 0.03);
  musicGain.gain.setTargetAtTime(0.65, now + durationSec, 0.18);
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.12,
  delay = 0,
  endFreq?: number
) {
  const ctx = getContext();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
  }

  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function playBellNote(freq: number, duration: number, volume: number, delay: number) {
  playTone(freq, duration, 'sine', volume, delay);
  playTone(freq * 2, duration * 0.65, 'triangle', volume * 0.28, delay);
}

function playWrongSlide(
  startFreq: number,
  endFreq: number,
  duration: number,
  volume: number,
  delay: number,
  withVibrato = false
) {
  const ctx = getContext();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const subOsc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(startFreq, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);

  subOsc.type = 'triangle';
  subOsc.frequency.setValueAtTime(startFreq * 0.5, start);
  subOsc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq * 0.5), start + duration);

  filter.type = 'lowpass';
  filter.Q.value = 3.2;
  filter.frequency.setValueAtTime(980, start);
  filter.frequency.exponentialRampToValueAtTime(340, start + duration);

  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.setValueAtTime(volume * 0.85, start + duration * 0.65);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

  if (withVibrato) {
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(6.5, start);
    lfoGain.gain.setValueAtTime(8, start);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start(start);
    lfo.stop(start + duration + 0.03);
  }

  osc.connect(filter);
  subOsc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  subOsc.start(start);
  osc.stop(start + duration + 0.03);
  subOsc.stop(start + duration + 0.03);
}

export function playClick() {
  playTone(540, 0.06, 'triangle', 0.08, 0, 680);
}

export function playTick() {
  playTone(760, 0.045, 'sine', 0.06, 0, 700);
}

export function playCorrect() {
  duckBackgroundMusic(0.75);

  // Sparkling ascending game-show chime
  playBellNote(523.25, 0.14, 0.14, 0); // C5
  playBellNote(659.25, 0.14, 0.14, 0.075); // E5
  playBellNote(783.99, 0.15, 0.15, 0.15); // G5

  // Celebratory full C-major chord bloom
  playBellNote(1046.5, 0.45, 0.17, 0.23); // C6
  playTone(523.25, 0.42, 'triangle', 0.08, 0.23);
  playTone(659.25, 0.42, 'triangle', 0.08, 0.23);
  playTone(783.99, 0.42, 'triangle', 0.08, 0.23);

  // Magical high sparkle overtones
  playTone(1318.51, 0.24, 'sine', 0.055, 0.31); // E6
  playTone(1567.98, 0.28, 'sine', 0.045, 0.38); // G6
  playTone(2093.0, 0.3, 'sine', 0.035, 0.45); // C7
}

export function playWrong() {
  duckBackgroundMusic(0.8);

  // Soft low thud on wrong pick
  playTone(130, 0.14, 'sine', 0.12, 0, 68);

  // Classic cartoon "wah-wah-waaah" descending trombone slides
  playWrongSlide(311.13, 285.0, 0.17, 0.11, 0.02);
  playWrongSlide(293.66, 268.0, 0.17, 0.11, 0.2);
  playWrongSlide(261.63, 174.61, 0.46, 0.13, 0.38, true);
}

export function playDiceRoll() {
  const notes = [280, 390, 310, 460, 350, 510, 420];
  notes.forEach((n, idx) => {
    playTone(n, 0.055, 'square', 0.035, idx * 0.09);
  });
}

export function playHop(stepIndex = 0) {
  const base = 440 + (stepIndex % 6) * 35;
  playTone(base, 0.075, 'sine', 0.1, 0, base * 1.18);
}

export function playLadderClimb() {
  const scale = [392, 440, 493.88, 587.33, 659.25, 783.99, 880];
  scale.forEach((freq, idx) => {
    playTone(freq, 0.11, 'triangle', 0.11, idx * 0.065);
  });
}

export function playSnakeSlide() {
  playTone(680, 0.52, 'sine', 0.12, 0, 180);
  playTone(520, 0.48, 'triangle', 0.07, 0.05, 150);
}

export function playVictory() {
  const melody = [
    { f: 523.25, d: 0.14, t: 0 },
    { f: 659.25, d: 0.14, t: 0.14 },
    { f: 783.99, d: 0.14, t: 0.28 },
    { f: 1046.5, d: 0.22, t: 0.42 },
    { f: 783.99, d: 0.14, t: 0.66 },
    { f: 1046.5, d: 0.45, t: 0.82 },
  ];
  melody.forEach((m) => playTone(m.f, m.d, 'triangle', 0.15, m.t));
}

export function playIntroFanfare() {
  const notes = [
    { f: 440, d: 0.11, t: 0 },
    { f: 554.37, d: 0.11, t: 0.11 },
    { f: 659.25, d: 0.12, t: 0.22 },
    { f: 880, d: 0.28, t: 0.34 },
  ];
  notes.forEach((n) => playTone(n.f, n.d, 'triangle', 0.13, n.t));
}

export function speakIntro(text: string) {
  if (isMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.98;
    utterance.pitch = 1.1;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on unsupported environments
  }
}
