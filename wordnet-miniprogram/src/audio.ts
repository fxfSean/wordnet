import {audioEndpoint, sentenceAudioEndpoint} from "./cloud-config";
import type {Accent} from "./study";

type InnerAudio = {
  src: string;
  volume: number;
  obeyMuteSwitch?: boolean;
  stop(): void;
  play(): void;
  destroy(): void;
  onPlay?(callback: () => void): void;
  onEnded?(callback: () => void): void;
  onPause?(callback: () => void): void;
  onError?(callback: (error: unknown) => void): void;
};

export type AudioKind = "word" | "sentence";
type AudioListener = (kind: AudioKind | null) => void;

let audio: InnerAudio | undefined;
let failed = false;
let pendingKind: AudioKind = "word";
let playingKind: AudioKind | null = null;
const audioListeners = new Set<AudioListener>();

function emitAudio(kind: AudioKind | null): void {
  if (playingKind === kind) return;
  playingKind = kind;
  for (const listener of audioListeners) listener(kind);
}

/** Subscribe to word/sentence playback so pages can animate their speaker icon. */
export function subscribeAudioState(listener: AudioListener): () => void {
  audioListeners.add(listener);
  listener(playingKind);
  return () => {
    audioListeners.delete(listener);
  };
}

export type Effect = "correct" | "wrong";
const effectPlayers: Partial<Record<Effect, InnerAudio>> = {};
const effectFiles: Record<Effect, string> = {
  correct: "/assets/audio/correct.wav",
  wrong: "/assets/audio/wrong.wav",
};

function player(): InnerAudio | undefined {
  if (audio) return audio;
  const factory = (wx as unknown as {createInnerAudioContext?: () => InnerAudio}).createInnerAudioContext;
  if (typeof factory !== "function") return undefined;
  audio = factory();
  audio.volume = 1;
  audio.obeyMuteSwitch = false;
  audio.onPlay?.(() => emitAudio(pendingKind));
  audio.onEnded?.(() => emitAudio(null));
  audio.onPause?.(() => emitAudio(null));
  audio.onError?.(() => {
    emitAudio(null);
    if (failed) return;
    failed = true;
    setTimeout(() => { failed = false; }, 5000);
    wx.showToast({title: "Audio unavailable", icon: "none"});
  });
  return audio;
}

export function wordAudioUrl(word: string, accent: Accent): string {
  const type = accent === "uk" ? 1 : 2;
  return audioEndpoint + "?audio=" + encodeURIComponent(word) + "&type=" + type;
}

export function sentenceAudioUrl(sentence: string): string {
  return sentenceAudioEndpoint + "?lan=en&spd=3&source=web&text=" + encodeURIComponent(sentence);
}

export function playUrl(url: string, kind: AudioKind = "word"): void {
  if (!url) return;
  const instance = player();
  if (!instance) return;
  pendingKind = kind;
  try {
    instance.stop();
    instance.src = url;
    instance.play();
    emitAudio(kind);
  } catch {
    emitAudio(null);
    wx.showToast({title: "Audio unavailable", icon: "none"});
  }
}

export function playWord(word: string, accent: Accent): void {
  playUrl(wordAudioUrl(word, accent), "word");
}

export function playSentence(sentence: string): void {
  playUrl(sentenceAudioUrl(sentence), "sentence");
}

/** Play a short local feedback sound for spelling practice. */
export function playEffect(kind: Effect): void {
  const factory = (wx as unknown as {createInnerAudioContext?: () => InnerAudio}).createInnerAudioContext;
  if (typeof factory !== "function") return;
  let instance = effectPlayers[kind];
  if (!instance) {
    instance = factory();
    instance.volume = 0.8;
    instance.obeyMuteSwitch = false;
    instance.src = effectFiles[kind];
    effectPlayers[kind] = instance;
  }
  try {
    instance.stop();
    instance.play();
  } catch {
    // Feedback sounds are optional; never interrupt the exercise with a toast.
  }
}

export function stopAudio(): void {
  try {
    audio?.stop();
  } catch {
    // The player may already be released on a previous page.
  }
  emitAudio(null);
  for (const instance of Object.values(effectPlayers)) {
    try {
      instance?.stop();
    } catch {
      // Ignore a disposed effect player.
    }
  }
}
