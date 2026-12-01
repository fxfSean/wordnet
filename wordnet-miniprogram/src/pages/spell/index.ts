import {books, bookById, cardByKey, cardsFor, type Card} from "../../catalog";
import {readState, writeState} from "../../local-store";
import {playEffect, playWord, stopAudio, subscribeAudioState} from "../../audio";
import {ensureBookPackage} from "../../book-packages";
import {ensureContentPackage} from "../../content-package";
import {applyChrome, themeClass, toggleTheme} from "../../theme";
import {
  answerSegments, attemptSegments, hintFor, rootHintFor, segmentWord,
  type AttemptSegment, type Segment,
} from "../../segments";
import type {Theme} from "../../study";

function practiceCards(mode: string): Card[] {
  const state = readState();
  const now = Date.now();
  const book = bookById(state.book) ?? books[0];
  if (!book) return [];
  const end = Math.min(state.unitEnd, book.unitCount);
  const pool = cardsFor(book.id, state.unitStart, end);
  const due = pool.filter(card => state.progress[card.key]?.nextReviewAt <= now)
    .sort((a, b) => state.progress[a.key].nextReviewAt - state.progress[b.key].nextReviewAt);
  const rest = pool.filter(card => !due.includes(card));
  return [...due, ...rest].slice(0, 20).map(card => {
    const ref = card.books.find(item => item.book === book.id);
    return ref ? {...card, unit: ref.unit} : card;
  });
}

function positionLabel(index: number, total: number): string {
  return total ? (index + 1) + " / " + total : "0 / 0";
}

let audioOff: (() => void) | undefined;

Page({
  data: {
    mode: "spell" as "spell" | "listen", queue: [] as Card[], index: 0,
    current: null as Card | null, input: "", checked: false, correct: false,
    feedback: "", total: 0, completed: 0, correctCount: 0, progressPercent: 0,
    accent: "us", empty: "No cards in this range.",
    theme: "dark" as Theme, themeClass: "theme-dark",
    soundEffects: true, positionLabel: "0 / 0", speaking: false,
    segments: [] as Segment[], attempt: [] as AttemptSegment[], answer: [] as AttemptSegment[],
    hint: "", rootHint: "", hintShown: false, saved: false,
  },
  onLoad(options: {mode?: string}) {
    audioOff?.();
    audioOff = subscribeAudioState(kind => this.setData({speaking: kind === "word"}));
    this.setData({mode: options.mode === "listen" ? "listen" : "spell"});
    this.load();
    ensureBookPackage(readState().book).then(loaded => {
      if (loaded) this.load();
    });
    ensureContentPackage().then(loaded => {
      if (loaded) this.refreshSegments();
    });
  },
  load() {
    const queue = practiceCards(this.data.mode);
    const state = readState();
    const current = queue[0] ?? null;
    const segments = current ? segmentWord(current.word, current.roots) : [];
    this.setData({
      queue,
      index: 0,
      current,
      input: "",
      checked: false,
      correct: false,
      feedback: "",
      total: queue.length,
      completed: 0,
      correctCount: 0,
      progressPercent: queue.length ? Math.round(1 / queue.length * 100) : 0,
      positionLabel: positionLabel(0, queue.length),
      accent: state.settings.accent,
      theme: state.settings.theme,
      themeClass: themeClass(state.settings.theme),
      soundEffects: state.settings.soundEffects,
      segments,
      attempt: [],
      answer: [],
      hint: hintFor(segments),
      rootHint: current ? rootHintFor(current.roots) : "",
      hintShown: false,
      saved: current ? state.savedWords.includes(current.word) : false,
    });
    applyChrome(state.settings.theme, true);
    if (current && this.data.mode === "listen") this.replay();
  },
  onShow() {
    audioOff?.();
    audioOff = subscribeAudioState(kind => this.setData({speaking: kind === "word"}));
    applyChrome(readState().settings.theme, true);
    if (!this.data.queue.length) this.load();
  },
  onHide() { audioOff?.(); audioOff = undefined; stopAudio(); },
  onUnload() { audioOff?.(); audioOff = undefined; stopAudio(); },
  refreshSegments() {
    const current = this.data.current;
    if (!current) return;
    const fresh = cardByKey(current.key);
    if (!fresh) return;
    const updated = {...fresh, unit: current.unit};
    const segments = segmentWord(updated.word, updated.roots);
    const state = readState();
    this.setData({
      current: updated,
      segments,
      attempt: this.data.checked ? attemptSegments(updated.word, this.data.input, segments) : [],
      answer: this.data.checked ? answerSegments(segments) : [],
      hint: hintFor(segments),
      rootHint: rootHintFor(updated.roots),
      saved: state.savedWords.includes(updated.word),
    });
  },
  setMode(event: WeChatTapEvent) {
    const mode = event.currentTarget.dataset.mode === "listen" ? "listen" : "spell";
    this.setData({mode});
    this.load();
  },
  input(event: WeChatInputEvent) {
    this.setData({input: event.detail.value, feedback: ""});
  },
  replay() {
    const current = this.data.current;
    if (current) playWord(current.word, this.data.accent === "uk" ? "uk" : "us");
  },
  showHint() {
    this.setData({hintShown: !this.data.hintShown});
  },
  check() {
    const current = this.data.current;
    if (!current || this.data.checked) return;
    const raw = this.data.input.trim();
    if (!raw) {
      this.setData({feedback: "Type the word first"});
      return;
    }
    const normalized = raw.toLowerCase().replace(/\s+/g, "");
    const correct = normalized === current.word.toLowerCase();
    const segments = this.data.segments.length ? this.data.segments : segmentWord(current.word, current.roots);
    this.setData({
      checked: true,
      correct,
      segments,
      attempt: attemptSegments(current.word, raw, segments),
      answer: answerSegments(segments),
      feedback: correct ? "Correct" : segments.length ? "Not quite" : "Answer: " + current.word,
      hintShown: false,
    });
    wx.hideKeyboard?.();
    if (correct) this.setData({correctCount: this.data.correctCount + 1});
    if (this.data.soundEffects) playEffect(correct ? "correct" : "wrong");
    playWord(current.word, this.data.accent === "uk" ? "uk" : "us");
  },
  skip() {
    const current = this.data.current;
    if (!current) return;
    if (!this.data.checked) {
      const segments = this.data.segments.length ? this.data.segments : segmentWord(current.word, current.roots);
      this.setData({
        checked: true, correct: false, segments,
        attempt: [], answer: answerSegments(segments),
        feedback: segments.length ? "Not quite" : "Answer: " + current.word,
        hintShown: false,
      });
      wx.hideKeyboard?.();
      if (this.data.soundEffects) playEffect("wrong");
      playWord(current.word, this.data.accent === "uk" ? "uk" : "us");
      return;
    }
    this.next();
  },
  next() {
    const nextIndex = this.data.index + 1;
    if (nextIndex >= this.data.queue.length) {
      this.setData({
        current: null, completed: this.data.total, progressPercent: 100,
        positionLabel: positionLabel(this.data.total - 1, this.data.total),
      });
      return;
    }
    const card = this.data.queue[nextIndex];
    const state = readState();
    const segments = segmentWord(card.word, card.roots);
    this.setData({
      index: nextIndex,
      current: card,
      input: "",
      checked: false,
      correct: false,
      feedback: "",
      completed: this.data.completed + 1,
      progressPercent: Math.round((nextIndex + 1) / this.data.total * 100),
      positionLabel: positionLabel(nextIndex, this.data.total),
      segments,
      attempt: [],
      answer: [],
      hint: hintFor(segments),
      rootHint: rootHintFor(card.roots),
      hintShown: false,
      saved: state.savedWords.includes(card.word),
    });
    if (this.data.mode === "listen") this.replay();
  },
  toggleSaved() {
    const current = this.data.current;
    if (!current) return;
    const state = readState();
    const saved = !state.savedWords.includes(current.word);
    const savedWords = saved
      ? [...state.savedWords, current.word]
      : state.savedWords.filter(word => word !== current.word);
    try {
      writeState({...state, savedWords});
      this.setData({saved});
    } catch {
      wx.showToast({title: "Could not update saved words", icon: "none"});
    }
  },
  restart() { this.load(); },
  home() { wx.navigateBack(); },
  toggleTheme() {
    const theme = toggleTheme(this.data.theme, true);
    this.setData({theme, themeClass: themeClass(theme)});
  },
});
