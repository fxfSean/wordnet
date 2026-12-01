import {books, bookById, cardByKey, cards, cardsFor, type Card, type Example} from "../../catalog";
import {readState, writeState} from "../../local-store";
import {applyRating, addStudyTime, buildQueue, type StudyState, type Theme} from "../../study";
import type {Rating} from "../../review";
import {summaryFor, type SummaryWord} from "../../summary";
import {playSentence, playWord, stopAudio, subscribeAudioState} from "../../audio";
import {ensureBookPackage} from "../../book-packages";
import {ensureContentPackage} from "../../content-package";
import {applyChrome, themeClass, toggleTheme} from "../../theme";
import {availableTabs, tabInsetFor, tabWidthFor, type DetailTab, type TabRow} from "../../detail-tabs";

type Root = {form: string; meaning: string; kind?: string};

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

let timer: ReturnType<typeof setInterval> | undefined;
let audioOff: (() => void) | undefined;
let activeEvent = "";
let activeSince = 0;
let lastFlush = 0;
let lastAutoKey = "";

function activeKeys(state: StudyState): string[] {
  const book = bookById(state.book) ?? books[0];
  if (!book) return cards.map(card => card.key);
  const end = Math.min(state.unitEnd, book.unitCount);
  return cardsFor(book.id, state.unitStart, end).map(card => card.key);
}

function examplesOf(card: Card): Example[] {
  return card.examples ?? [];
}

Page({
  data: {
    card: null as Card | null, revealed: false, remaining: 0, completed: 0, waiting: "",
    dueOnly: false, extra: false, feedback: "", examples: [] as Example[], primaryExample: null as Example | null,
    note: "", accent: "us",
    autoplay: true, progressPercent: 0, total: 0, accentLabel: "US", cardUnit: 0,
    phrases: [] as Example[], roots: [] as Root[],
    derivatives: [] as string[], synonyms: [] as string[], antonyms: [] as string[],
    detailTabs: [] as TabRow[], activeTab: "phrases" as DetailTab, tabIndex: 0, tabOffset: 0,
    tabWidth: 25, tabInset: 3, hasDetails: false, drawerOpen: false,
    summaryWords: [] as SummaryWord[], summaryMeta: "", expandedKey: "",
    saved: false, learned: false, speaking: false,
    theme: "dark" as Theme, themeClass: "theme-dark",
  },
  onLoad(options: {mode?: string}) {
    this.setData({dueOnly: options.mode === "review"});
  },
  onShow() {
    audioOff?.();
    audioOff = subscribeAudioState(kind => this.setData({speaking: kind === "word"}));
    this.refresh();
    applyChrome(readState().settings.theme, true);
    ensureBookPackage(readState().book).then(loaded => {
      if (loaded) this.refresh();
    });
    ensureContentPackage().then(loaded => {
      if (loaded) this.refresh();
    });
    activeSince = Date.now();
    lastFlush = activeSince;
    if (timer !== undefined) clearInterval(timer);
    timer = setInterval(() => {
      if (Date.now() - lastFlush >= 60_000) this.flushTime();
      if (!this.data.card) this.refresh();
    }, 5000);
  },
  onHide() { audioOff?.(); audioOff = undefined; this.flushTime(); this.stopTimer(); stopAudio(); },
  onUnload() { audioOff?.(); audioOff = undefined; this.flushTime(); this.stopTimer(); stopAudio(); },
  stopTimer() { if (timer !== undefined) clearInterval(timer); timer = undefined; },
  flushTime() {
    if (!activeSince) return;
    const now = Date.now();
    const elapsed = now - activeSince;
    activeSince = now;
    lastFlush = now;
    if (elapsed <= 0) return;
    try { writeState(addStudyTime(readState(), elapsed, now)); }
    catch { /* progress writes surface their own errors */ }
  },
  refresh() {
    const now = Date.now();
    const state = readState();
    const keys = activeKeys(state);
    const queue = buildQueue(keys, state, now, this.data.dueOnly, this.data.extra);
    const card = queue[0] ? cardByKey(queue[0]) ?? null : null;
    const currentBook = bookById(state.book) ?? books[0];
    const reviews = keys
      .map(key => state.progress[key]?.nextReviewAt)
      .filter((value): value is number => typeof value === "number");
    const nextReview = reviews.length ? Math.min(...reviews) : Infinity;
    const wait = Math.max(1, Math.ceil((nextReview - now) / 60000));
    activeEvent = card ? card.key + "|" + now : "";
    const membership = card?.books.find(ref => ref.book === currentBook?.id) ?? card?.books[0];
    const total = this.data.completed + queue.length;
    const sameCard = card !== null && this.data.card?.key === card.key;
    const examples = card ? examplesOf(card) : [];
    const tabs = availableTabs(card);
    const activeTab = sameCard && tabs.some(item => item.id === this.data.activeTab)
      ? this.data.activeTab
      : (tabs[0]?.id ?? "phrases");
    const tabIndex = Math.max(0, tabs.findIndex(item => item.id === activeTab));
    const hasDetails = tabs.length > 0;
    const waiting = !card && Number.isFinite(wait) && wait <= 10 ? "Next review in " + wait + " min" : "";
    const summaryWords = summaryFor(state.progress, now, key => cardByKey(key));
    const summaryMeta = summaryWords.length
      ? summaryWords.length + (summaryWords.length === 1 ? " word" : " words") + " studied today"
      : (waiting || "No cards due right now.");
    this.setData({
      card, revealed: sameCard ? this.data.revealed : false, remaining: queue.length,
      examples,
      primaryExample: examples[0] ?? null,
      phrases: card?.phrases ?? [],
      roots: card?.roots ?? [],
      derivatives: unique(card?.derivatives ?? []),
      synonyms: unique(card?.synonyms ?? []),
      antonyms: unique(card?.antonyms ?? []),
      activeTab,
      detailTabs: tabs,
      tabIndex,
      tabOffset: tabIndex * 100,
      tabWidth: tabWidthFor(tabs.length),
      tabInset: tabInsetFor(tabs.length),
      hasDetails,
      saved: card ? state.savedWords.includes(card.word) : false,
      learned: card ? !!state.progress[card.key] : false,
      feedback: card ? this.data.feedback : "",
      waiting,
      summaryWords,
      summaryMeta,
      expandedKey: card ? "" : this.data.expandedKey,
      note: card ? (state.notes[card.word] ?? "") : "",
      accent: state.settings.accent,
      accentLabel: state.settings.accent === "uk" ? "UK" : "US",
      autoplay: state.settings.autoplay,
      cardUnit: membership?.unit ?? 0,
      total,
      progressPercent: total ? Math.round(this.data.completed / total * 100) : 0,
      theme: state.settings.theme,
      themeClass: themeClass(state.settings.theme),
    });
    if (!card) {
      lastAutoKey = "";
    } else if (state.settings.autoplay && card.key !== lastAutoKey) {
      lastAutoKey = card.key;
      playWord(card.word, state.settings.accent === "uk" ? "uk" : "us");
    }
  },
  reveal() {
    if (!this.data.card) return;
    this.setData({revealed: true});
  },
  speakWord() {
    if (this.data.card) playWord(this.data.card.word, this.data.accent === "uk" ? "uk" : "us");
  },
  speakExample(event: WeChatTapEvent) {
    const index = Number(event.currentTarget.dataset.index ?? 0);
    const example = this.data.examples[index];
    if (example) playSentence(example.en);
  },
  saveSentence(event: WeChatTapEvent) {
    const card = this.data.card;
    const example = this.data.examples[Number(event.currentTarget.dataset.index ?? 0)];
    if (!card || !example) return;
    const state = readState();
    if (state.savedSentences.some(row => row.en === example.en)) {
      wx.showToast({title: "Already in sentence bank", icon: "none"});
      return;
    }
    try {
      writeState({...state, savedSentences: [...state.savedSentences, {
        en: example.en, zh: example.zh, word: card.word, pos: card.pos,
      }].slice(-500)});
      wx.showToast({title: "Sentence saved", icon: "none"});
    } catch {
      wx.showToast({title: "Could not save the sentence", icon: "none"});
    }
  },
  editNote() {
    const card = this.data.card;
    if (!card) return;
    wx.showModal({
      title: "Note · " + card.word,
      editable: true,
      content: this.data.note,
      placeholderText: "Add a memory hook, translation or usage note",
      success: result => {
        if (!result.confirm) return;
        const state = readState();
        const notes = {...state.notes};
        const value = (result.content ?? "").trim();
        if (value) notes[card.word] = value;
        else delete notes[card.word];
        try {
          writeState({...state, notes});
          this.setData({note: value});
        } catch {
          wx.showToast({title: "Could not save the note", icon: "none"});
        }
      },
    });
  },
  know() { this.rate("know"); },
  fuzzy() { this.rate("fuzzy"); },
  dontKnow() { this.rate("dont_know"); },
  selectTab(event: WeChatTapEvent) {
    const tab = event.currentTarget.dataset.tab as DetailTab;
    const index = this.data.detailTabs.findIndex(item => item.id === tab);
    if (index < 0) return;
    this.setData({activeTab: tab, tabIndex: index, tabOffset: index * 100});
  },
  toggleSaved() {
    const card = this.data.card;
    if (!card) return;
    const state = readState();
    const saved = !state.savedWords.includes(card.word);
    const savedWords = saved
      ? [...state.savedWords, card.word]
      : state.savedWords.filter(word => word !== card.word);
    try {
      writeState({...state, savedWords});
      this.setData({saved});
    } catch {
      wx.showToast({title: "Could not update saved words", icon: "none"});
    }
  },
  openDrawer() {
    if (this.data.examples.length) this.setData({drawerOpen: true});
  },
  closeDrawer() {
    this.setData({drawerOpen: false});
  },
  noop() {},
  rate(rating: Rating) {
    const card = this.data.card;
    if (!card || !this.data.revealed || !activeEvent) return;
    const eventId = activeEvent;
    activeEvent = "";
    const now = Date.now();
    const next = applyRating(readState(), card.key, rating, eventId, now);
    try {
      writeState(next);
    } catch {
      activeEvent = eventId;
      wx.showToast({title: "Could not save. Try again.", icon: "none"});
      return;
    }
    const days = Math.round((next.progress[card.key].nextReviewAt - now) / 86_400_000);
    const interval = rating === "dont_know"
      ? "10 min"
      : rating === "fuzzy"
        ? "30 min"
        : days + (days === 1 ? " day" : " days");
    this.setData({
      completed: this.data.completed + 1,
      feedback: card.word + " · Review again in " + interval,
      drawerOpen: false,
    });
    this.refresh();
  },
  toggleSummaryItem(event: WeChatTapEvent) {
    const key = event.currentTarget.dataset.key;
    this.setData({expandedKey: this.data.expandedKey === key ? "" : key});
  },
  continueStudy() {
    this.setData({extra: true, dueOnly: false, expandedKey: ""});
    this.refresh();
    if (!this.data.card) {
      wx.showToast({title: "No more cards in this range", icon: "none"});
    }
  },
  home() { wx.navigateBack(); },
  toggleTheme() {
    const theme = toggleTheme(this.data.theme, true);
    this.setData({theme, themeClass: themeClass(theme)});
  },
});
