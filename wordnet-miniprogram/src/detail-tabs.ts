export type DetailTab = "phrases" | "family" | "roots" | "synonyms";
export type TabRow = {id: DetailTab; label: string};

type TabSource = {
  phrases?: unknown[];
  derivatives?: unknown[];
  roots?: unknown[];
  synonyms?: unknown[];
  antonyms?: unknown[];
};

const labels: Record<DetailTab, string> = {
  phrases: "Collocations",
  family: "Word family",
  roots: "Roots",
  synonyms: "Synonyms",
};

/** Only expose tabs that actually have something to show. */
export function availableTabs(card: TabSource | null): TabRow[] {
  if (!card) return [];
  const tabs: TabRow[] = [];
  if (card.phrases?.length) tabs.push({id: "phrases", label: labels.phrases});
  if (card.derivatives?.length) tabs.push({id: "family", label: labels.family});
  if (card.roots?.length) tabs.push({id: "roots", label: labels.roots});
  if (card.synonyms?.length || card.antonyms?.length) {
    tabs.push({id: "synonyms", label: labels.synonyms});
  }
  return tabs;
}

export function tabWidthFor(count: number): number {
  return count ? Number((100 / count).toFixed(4)) : 100;
}

export function tabInsetFor(count: number): number {
  return count ? Number((12 / count).toFixed(2)) : 0;
}
