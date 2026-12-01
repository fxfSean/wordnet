const {test} = require("node:test");
const assert = require("node:assert/strict");
const {summaryFor} = require("../miniprogram/summary.js");

test("today's summary dedupes senses and ignores other days", () => {
  const now = Date.UTC(2026, 11, 1, 12);
  const yesterday = now - 86_400_000;
  const progress = {
    "a|1": {lastReviewedAt: now},
    "a|2": {lastReviewedAt: now + 1000},
    "b|1": {lastReviewedAt: now - 1000},
    "c|1": {lastReviewedAt: yesterday},
  };
  const cards = {
    "a|1": {word: "alpha", pos: "noun", definition: "first"},
    "a|2": {word: "alpha", pos: "adj", definition: "second"},
    "b|1": {word: "beta", pos: "noun", definition: "b"},
    "c|1": {word: "gamma", pos: "noun", definition: "c"},
  };
  const rows = summaryFor(progress, now, key => cards[key]);
  assert.deepEqual(rows.map(row => row.word), ["alpha", "beta"]);
  assert.equal(rows[0].definition, "second");
});
