export type SegmentKind = "prefix" | "root" | "suffix" | "stem";
export type Segment = {text: string; kind: SegmentKind};
export type AttemptSegment = {text: string; tone: "good" | "bad"};
export type RootHint = string;
type Root = {form: string; meaning: string; kind?: string};

const vowels = new Set(["a", "e", "i", "o", "u", "y"]);
const stemSuffixes = [
  "ically", "ally", "tion", "sion", "ment", "ness", "able", "ible",
  "ous", "ive", "ity", "ing", "ed", "ly", "al",
];

function isVowel(char: string): boolean {
  return vowels.has(char);
}

/** Split an unmatched stem into readable chunks (a light hyphenation heuristic). */
function splitStem(text: string): string[] {
  if (text.length <= 3) return [text];
  for (const suffix of stemSuffixes) {
    if (text.length > suffix.length + 2 && text.endsWith(suffix)) {
      return [...splitStem(text.slice(0, -suffix.length)), suffix];
    }
  }

  const groups: Array<{start: number; end: number}> = [];
  for (let index = 0; index < text.length; index += 1) {
    if (!isVowel(text[index])) continue;
    if (index > 0 && isVowel(text[index - 1])) {
      groups[groups.length - 1].end = index + 1;
    } else {
      groups.push({start: index, end: index + 1});
    }
  }
  if (groups.length > 1) {
    const last = groups[groups.length - 1];
    if (last.start === text.length - 1 && text[last.start] === "e") groups.pop();
  }
  if (groups.length <= 1) return [text];

  const cuts: number[] = [];
  for (let index = 0; index < groups.length - 1; index += 1) {
    const prevEnd = groups[index].end;
    const nextStart = groups[index + 1].start;
    const cluster = nextStart - prevEnd;
    const cut = cluster <= 1 ? prevEnd : prevEnd + 1;
    if (cut > (cuts[cuts.length - 1] ?? 0) && cut < text.length) cuts.push(cut);
  }

  const parts: string[] = [];
  let start = 0;
  for (const cut of cuts) {
    parts.push(text.slice(start, cut));
    start = cut;
  }
  parts.push(text.slice(start));
  return parts.filter(Boolean);
}

function cleanForm(form: string): string {
  return form.replace(/[^a-z]/gi, "").toLowerCase();
}

function rootMarks(word: string, roots?: Root[]): Array<{start: number; end: number; kind: SegmentKind}> {
  if (!roots?.length) return [];
  const marks: Array<{start: number; end: number; kind: SegmentKind}> = [];
  const add = (start: number, end: number, kind: SegmentKind) => {
    if (start < 0 || end > word.length || start >= end) return;
    if (marks.some(mark => start < mark.end && end > mark.start)) return;
    marks.push({start, end, kind});
  };

  for (const root of roots) {
    if (root.kind !== "prefix") continue;
    const form = cleanForm(root.form);
    if (form && word.startsWith(form)) add(0, form.length, "prefix");
  }
  for (const root of roots) {
    if (root.kind !== "suffix") continue;
    const form = cleanForm(root.form);
    if (form && word.endsWith(form)) add(word.length - form.length, word.length, "suffix");
  }
  const forms = roots
    .filter(root => root.kind !== "prefix" && root.kind !== "suffix")
    .map(root => cleanForm(root.form))
    .filter(Boolean)
    .sort((left, right) => right.length - left.length);
  for (const form of forms) {
    let start = word.indexOf(form);
    while (start >= 0) {
      if (!marks.some(mark => start < mark.end && start + form.length > mark.start)) {
        add(start, start + form.length, "root");
        break;
      }
      start = word.indexOf(form, start + 1);
    }
  }
  return marks.sort((left, right) => left.start - right.start);
}

/**
 * Build display segments that always cover the whole word. Known prefixes,
 * roots and suffixes come from the open morpheme dataset; unmatched stems are
 * split with a small syllable heuristic.
 */
export function segmentWord(word: string, roots?: Root[]): Segment[] {
  const lower = word.toLowerCase();
  if (!/^[a-z]+$/.test(lower)) return [];
  const marks = rootMarks(lower, roots);
  const segments: Segment[] = [];
  let cursor = 0;
  for (const mark of marks) {
    if (mark.start > cursor) {
      for (const part of splitStem(lower.slice(cursor, mark.start))) {
        segments.push({text: part, kind: "stem"});
      }
    }
    segments.push({text: lower.slice(mark.start, mark.end), kind: mark.kind});
    cursor = mark.end;
  }
  if (cursor < lower.length) {
    for (const part of splitStem(lower.slice(cursor))) segments.push({text: part, kind: "stem"});
  }
  if (!segments.length) return splitStem(lower).map(text => ({text, kind: "stem" as const}));
  return segments;
}

export function attemptSegments(word: string, input: string, segments: Segment[]): AttemptSegment[] {
  if (!segments.length) return [];
  const clean = input.toLowerCase().replace(/[^a-z]/g, "");
  let cursor = 0;
  const result: AttemptSegment[] = [];
  for (const segment of segments) {
    const typed = clean.slice(cursor, cursor + segment.text.length);
    cursor += segment.text.length;
    result.push({
      text: typed.padEnd(segment.text.length, "_"),
      tone: typed === segment.text.toLowerCase() ? "good" : "bad",
    });
  }
  if (cursor < clean.length) result.push({text: clean.slice(cursor), tone: "bad"});
  return result;
}

export function answerSegments(segments: Segment[]): AttemptSegment[] {
  return segments.map(segment => ({text: segment.text, tone: "good"}));
}

export function hintFor(segments: Segment[]): string {
  return segments
    .map(segment => segment.text[0] + "_".repeat(Math.max(0, segment.text.length - 1)))
    .join(" · ");
}

export function rootHintFor(roots?: Root[]): RootHint {
  if (!roots?.length) return "";
  const strong = roots.filter(root => root.kind === "prefix" || root.kind === "root");
  if (!strong.length) return "";
  return strong.map(root => root.form + " " + root.meaning).join(" · ");
}
