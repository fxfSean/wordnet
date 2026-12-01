const {test} = require("node:test");
const assert = require("node:assert/strict");
const {availableTabs, tabInsetFor, tabWidthFor} = require("../miniprogram/detail-tabs.js");

test("empty detail tabs are hidden", () => {
  assert.deepEqual(availableTabs(null), []);
  assert.deepEqual(availableTabs({}), []);
  assert.deepEqual(availableTabs({phrases: [], roots: []}), []);
  assert.deepEqual(availableTabs({phrases: [{}]}).map(tab => tab.id), ["phrases"]);
  assert.deepEqual(availableTabs({derivatives: ["x"]}).map(tab => tab.id), ["family"]);
  assert.deepEqual(availableTabs({synonyms: [], antonyms: ["y"]}).map(tab => tab.id), ["synonyms"]);
  assert.deepEqual(
    availableTabs({phrases: [{}], derivatives: ["x"], roots: [{}], antonyms: ["y"]})
      .map(tab => tab.id),
    ["phrases", "family", "roots", "synonyms"],
  );
});

test("tab metrics follow the visible tab count", () => {
  assert.equal(tabWidthFor(4), 25);
  assert.equal(tabWidthFor(2), 50);
  assert.equal(tabWidthFor(0), 100);
  assert.equal(tabInsetFor(4), 3);
  assert.equal(tabInsetFor(2), 6);
  assert.equal(tabInsetFor(0), 0);
});
