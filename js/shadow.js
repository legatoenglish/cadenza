/* Cadenza shadowing helpers: which sentence is playing, and how long to wait in echo mode. No DOM. */
export const Shadow = (function () {
  'use strict';
  var RATES = [0.85, 1, 1.1];

  function sentenceAt(sentences, t) {
    for (var i = 0; i < sentences.length; i++) {
      if (t < sentences[i].t1) return i;
    }
    return sentences.length - 1;
  }

  function echoGapMs(s, rate) { return Math.round(((s.t1 - s.t0) / rate + 0.8) * 1000); }

  function range(s, duration) {
    return { from: Math.max(0, +(s.t0 - 0.15).toFixed(2)), to: Math.min(duration, +(s.t1 + 0.2).toFixed(2)) };
  }

  return { RATES: RATES, sentenceAt: sentenceAt, echoGapMs: echoGapMs, range: range };
})();
