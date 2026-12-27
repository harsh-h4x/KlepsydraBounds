# Which event happened first?

A two-minute synthetic exercise for incident analysts. We have two fictional log records, R1 and R2, from independently calibrated clocks. The displayed ordering is R1 first, but does that establish actual ordering?

| Record | Displayed UTC | Calibration |
|---|---|---|
| R1 | `2026-12-26T12:00:00.100Z` | 0–400 ms fast |
| R2 | `2026-12-26T12:00:00.200Z` | 0–400 ms fast |

Assume no additional error, and assume the calibration bounds really apply to the event timestamps. They are illustrative, not measured. Before reading the answer, decide what an incident timeline may claim.

```js
import { fromObservation, classify, deltaBounds, formatWindow } from 'klepsydrabounds';
const bounds = { offsetMinMs: 0, offsetMaxMs: 400, uncertaintyBeforeMs: 0, uncertaintyAfterMs: 0 };
const a = fromObservation('2026-12-26T12:00:00.100Z', bounds);
const b = fromObservation('2026-12-26T12:00:00.200Z', bounds);
console.log(formatWindow(a), formatWindow(b));
console.log(classify(a, b), deltaBounds(a, b));
// overlap { minMs: -300, maxMs: 500 }
const b2 = fromObservation('2026-12-26T12:00:00.700Z', bounds);
console.log(classify(a, b2), deltaBounds(a, b2));
// before { minMs: 200, maxMs: 1000 }
```

**Answer:** The first pair's windows overlap: R1 can fall between 11:59:59.700 and 12:00:00.100, R2 between 11:59:59.800 and 12:00:00.200. B−A ranges from −300 to +500 ms. The true ordering is not established. If the second record instead displays 12:00:00.700, its window is 12:00:00.300–12:00:00.700 and B−A is +200 to +1000 ms, so R1 must precede R2 conditional on those bounds.

Write a one-sentence finding that cites R1 and R2, states the calibration assumption, distinguishes recorded order from inferred order, and does not infer causation or simultaneous activity. If a clock has no known bounds, pass `null` and report `undetermined`, not exact time.

The exact library calls and assertions above were executed against KlepsydraBounds v0.1.0 in an offline synthetic exercise. Connect this exercise with [SeshatRecordBench](https://github.com/harsh-h4x/SeshatRecordBench) for evidence citation practice, but do not treat it as part of the existing benchmark: its timeline questions test displayed recorded order, and its gold labels remain unchanged. [Interactive practice](https://huggingface.co/spaces/Vintageitself/SeshatRecordBench-Demo).
