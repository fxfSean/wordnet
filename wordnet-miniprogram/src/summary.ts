import {studyDate} from "./review";

export type SummaryWord = {
  word: string;
  pos: string;
  definition: string;
  key: string;
};

type SummaryCard = {word: string; pos: string; definition: string};

type ProgressRow = {lastReviewedAt?: number};

/**
 * Unique words reviewed on the local study day, newest first. Duplicate senses
 * of the same lemma share one row; the most recent sense wins.
 */
export function summaryFor(
  progress: Record<string, ProgressRow | undefined>,
  now: number,
  resolve: (key: string) => SummaryCard | undefined,
): SummaryWord[] {
  const today = studyDate(now);
  const rows: Array<{key: string; at: number; card: SummaryCard}> = [];
  for (const [key, row] of Object.entries(progress)) {
    const at = row?.lastReviewedAt ?? 0;
    if (!at || studyDate(at) !== today) continue;
    const card = resolve(key);
    if (!card) continue;
    rows.push({key, at, card});
  }
  rows.sort((left, right) => right.at - left.at || left.card.word.localeCompare(right.card.word));
  const seen = new Set<string>();
  const result: SummaryWord[] = [];
  for (const row of rows) {
    if (seen.has(row.card.word)) continue;
    seen.add(row.card.word);
    result.push({
      word: row.card.word,
      pos: row.card.pos,
      definition: row.card.definition,
      key: row.key,
    });
  }
  return result;
}
