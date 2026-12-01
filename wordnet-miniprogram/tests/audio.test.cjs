const {test} = require("node:test");
const assert = require("node:assert/strict");
const {playSentence, playWord, stopAudio, subscribeAudioState} = require("../miniprogram/audio.js");

test("word playback toggles the speaker animation state", () => {
  const events = [];
  let ended;
  global.wx = {
    createInnerAudioContext: () => ({
      src: "",
      volume: 1,
      obeyMuteSwitch: false,
      stop() {},
      play() {},
      destroy() {},
      onPlay() {},
      onEnded(callback) { ended = callback; },
      onPause() {},
      onError() {},
    }),
    showToast() {},
  };
  const off = subscribeAudioState(kind => events.push(kind));
  assert.deepEqual(events, [null]);
  playWord("test", "us");
  assert.equal(events[events.length - 1], "word");
  ended();
  assert.equal(events[events.length - 1], null);
  playSentence("hello");
  assert.equal(events[events.length - 1], "sentence");
  stopAudio();
  assert.equal(events[events.length - 1], null);
  off();
  delete global.wx;
});
