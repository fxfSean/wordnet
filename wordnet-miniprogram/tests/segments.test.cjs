const {test} = require("node:test");
const assert = require("node:assert/strict");
const {
  answerSegments, attemptSegments, hintFor, segmentWord,
} = require("../miniprogram/segments.js");

test("segmentation always covers the whole word", () => {
  const cases = [
    ["unhappy", [{form: "un-", meaning: "not", kind: "prefix"}]],
    ["biography", [
      {form: "bio", meaning: "life", kind: "root"},
      {form: "graphy", meaning: "write", kind: "root"},
    ]],
    ["intrinsically", [{form: "-ly", meaning: "in a way", kind: "suffix"}]],
    ["filter", [{form: "-er", meaning: "doer", kind: "suffix"}]],
    ["native", [{form: "-ive", meaning: "having", kind: "suffix"}]],
    ["transport", [
      {form: "trans-", meaning: "across", kind: "prefix"},
      {form: "port", meaning: "carry", kind: "root"},
    ]],
  ];
  for (const [word, roots] of cases) {
    const segments = segmentWord(word, roots);
    assert.ok(segments.length >= 1, word);
    assert.equal(segments.map(segment => segment.text).join(""), word);
  }
  assert.deepEqual(segmentWord("a.m.", []), []);
});

test("attempt segments mark correct and wrong chunks", () => {
  const segments = segmentWord("unhappy", [{form: "un-", meaning: "not", kind: "prefix"}]);
  const good = attemptSegments("unhappy", "unhappy", segments);
  assert.ok(good.every(segment => segment.tone === "good"));
  const bad = attemptSegments("unhappy", "unhappx", segments);
  assert.ok(bad.some(segment => segment.tone === "bad"));
  assert.equal(bad.map(segment => segment.text).join(""), "unhappx");
  assert.equal(answerSegments(segments).map(segment => segment.text).join(""), "unhappy");
  assert.match(hintFor(segments), /_/);
});
