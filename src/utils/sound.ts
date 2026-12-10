// Synthesized gentle Web Audio API sound effects (no external files required)

let audioCtx: AudioContext | null = null;
let isMuted = false;

function getContext(): AudioContext | null {
  if (isMuted || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundMuted(muted: boolean) {
  isMuted = muted;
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

export function playClick() {
  playTone(540, 0.06, 'triangle', 0.08, 0, 680);
}

export function playTick() {
  playTone(760, 0.045, 'sine', 0.06, 0, 700);
}

export function playCorrect() {
  playTone(523.25, 0.12, 'triangle', 0.13, 0);
  playTone(659.25, 0.12, 'triangle', 0.13, 0.09);
  playTone(783.99, 0.14, 'triangle', 0.14, 0.18);
  playTone(1046.5, 0.24, 'sine', 0.14, 0.27);
}

export function playWrong() {
  playTone(320, 0.16, 'triangle', 0.11, 0, 260);
  playTone(240, 0.24, 'triangle', 0.1, 0.15, 190);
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
