import { fromObservation, classify, deltaBounds, formatWindow } from "../src/index.js";
const a = fromObservation("2026-12-26T12:00:00.000Z", {
  offsetMinMs: 300, offsetMaxMs: 900, uncertaintyBeforeMs: 100, uncertaintyAfterMs: 100
});
const b = fromObservation("2026-12-26T12:00:00.200Z", {
  offsetMinMs: -500, offsetMaxMs: 100, uncertaintyBeforeMs: 50, uncertaintyAfterMs: 50
});
const c = fromObservation("2026-12-26T12:00:00.250Z", null);
const d = fromObservation("2026-12-26T12:00:00.100Z", {
  offsetMinMs: 500, offsetMaxMs: 600, uncertaintyBeforeMs: 0, uncertaintyAfterMs: 100
});
console.log(JSON.stringify({
  notice: "Fictional incident timeline; assumptions supplied by the caller.",
  a: formatWindow(a), b: formatWindow(b), c: formatWindow(c), d: formatWindow(d),
  aToB: classify(a, b), aToBDelta: deltaBounds(a, b), aToC: classify(a, c),
  aToD: classify(a, d)
}, null, 2));
