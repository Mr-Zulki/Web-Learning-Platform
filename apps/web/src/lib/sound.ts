import { useCallback, useEffect, useState } from "react";

const SOUND_PREF_KEY = "codecraft.sound.v1";
const SOUND_EVENT = "codecraft:sound-change";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    try {
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

export function getSoundEnabled(): boolean {
  if (typeof localStorage === "undefined") return true;
  try {
    const raw = localStorage.getItem(SOUND_PREF_KEY);
    return raw !== "off";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(SOUND_PREF_KEY, enabled ? "on" : "off");
    } catch {
      // Ignore storage failures.
    }
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: enabled }));
  }
}

export function useSoundPreference(): [boolean, (next?: boolean) => void] {
  const [enabled, setEnabled] = useState<boolean>(getSoundEnabled);

  useEffect(() => {
    const onSync = (event: Event) => {
      const custom = event as CustomEvent<boolean>;
      if (typeof custom.detail === "boolean") {
        setEnabled(custom.detail);
      } else {
        setEnabled(getSoundEnabled());
      }
    };
    window.addEventListener(SOUND_EVENT, onSync);
    return () => window.removeEventListener(SOUND_EVENT, onSync);
  }, []);

  const toggle = useCallback(
    (next?: boolean) => {
      const value = typeof next === "boolean" ? next : !enabled;
      setEnabled(value);
      setSoundEnabled(value);
    },
    [enabled]
  );

  return [enabled, toggle];
}

/**
 * Warm up the shared AudioContext inside a synchronous user gesture so
 * asynchronous test evaluation never loses autoplay permission.
 */
export function unlockCelebrationAudio(): void {
  if (!getSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => undefined);
  }
}

function scheduleCelebrationNotes(ctx: AudioContext): void {
  const now = ctx.currentTime + 0.02;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.18, now);
  master.connect(ctx.destination);

  // Bright ascending celebratory arpeggio: C5 -> E5 -> G5 -> B5 -> C6 + warm harmony
  const notes: Array<{ freq: number; start: number; duration: number; type: OscillatorType; gain: number }> = [
    { freq: 523.25, start: 0.0, duration: 0.16, type: "triangle", gain: 0.55 }, // C5
    { freq: 659.25, start: 0.09, duration: 0.16, type: "triangle", gain: 0.6 }, // E5
    { freq: 783.99, start: 0.18, duration: 0.18, type: "triangle", gain: 0.65 }, // G5
    { freq: 987.77, start: 0.28, duration: 0.2, type: "sine", gain: 0.55 }, // B5
    { freq: 1046.5, start: 0.39, duration: 0.48, type: "triangle", gain: 0.75 }, // C6
    { freq: 523.25, start: 0.39, duration: 0.45, type: "sine", gain: 0.35 }, // C5 root warmth
    { freq: 1567.98, start: 0.48, duration: 0.32, type: "sine", gain: 0.22 }, // G6 sparkle overtone
  ];

  for (const note of notes) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = note.type;
    osc.frequency.setValueAtTime(note.freq, now + note.start);

    env.gain.setValueAtTime(0.0001, now + note.start);
    env.gain.exponentialRampToValueAtTime(note.gain, now + note.start + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.duration);

    osc.connect(env);
    env.connect(master);

    osc.start(now + note.start);
    osc.stop(now + note.start + note.duration + 0.02);
  }
}

/**
 * Play a short, original celebratory chime via the Web Audio API.
 *
 * Safe against browser autoplay blocks and missing Web Audio support; never
 * throws or triggers on ordinary page loads.
 */
export function playCelebrationTune(): boolean {
  if (!getSoundEnabled()) return false;

  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === "suspended") {
      void ctx
        .resume()
        .then(() => {
          if (getSoundEnabled() && ctx.state === "running") {
            scheduleCelebrationNotes(ctx);
          }
        })
        .catch(() => undefined);
      return true;
    }

    scheduleCelebrationNotes(ctx);
    return true;
  } catch {
    return false;
  }
}
