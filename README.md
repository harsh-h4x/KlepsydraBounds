# KlepsydraBounds

Local, dependency-free UTC timestamp uncertainty arithmetic for incident analysts and software reliability engineers. Named for an ancient water-clock motif.

When two events occur on clocks with different error bounds, comparing displayed timestamp strings can produce false confidence. KlepsydraBounds calculates possible reference-UTC windows using **caller-supplied** calibration bounds, and reports conservative ordering.

## Install and use

Node.js 18+; ESM and CommonJS supported, with TypeScript declarations. No runtime dependencies.

```sh
npm install ./klepsydrabounds-0.1.0.tgz
```

From a checked-out source tree, run `npm test` and `npm run demo`.

```js
import { fromObservation, classify, formatWindow, deltaBounds } from "klepsydrabounds";

const a = fromObservation("2026-12-26T12:00:00.000Z", {
  offsetMinMs: 300,
  offsetMaxMs: 900,
  uncertaintyBeforeMs: 100,
  uncertaintyAfterMs: 100
});
const b = fromObservation("2026-12-26T12:00:00.200Z", {
  offsetMinMs: -500,
  offsetMaxMs: 100,
  uncertaintyBeforeMs: 50,
  uncertaintyAfterMs: 50
});

console.log(formatWindow(a));
// { earliest: "2026-12-26T11:59:59.000Z", latest: "2026-12-26T11:59:59.800Z" }
console.log(classify(a, b)); // before
console.log(deltaBounds(a, b)); // { minMs: 250, maxMs: 1750 }

const unknown = fromObservation("2026-12-26T12:00:00.250Z", null);
console.log(classify(a, unknown)); // undetermined
```

The offset is **reported clock time minus reference UTC**: a positive value is a fast clock. The possible true timestamp is bounded by:

```text
earliest = reported - offsetMaxMs - uncertaintyBeforeMs
latest   = reported - offsetMinMs + uncertaintyAfterMs
```

The uncertainty term describes all additional error attributed to the reported observation, including rounding, if applicable. Supply explicit bounds; a missing calibration is `null`. A zero bound asserts exactness and must not be used for unknown accuracy. These are mathematical bounds, not measured probabilities or confidence intervals.

## API

| Function | Result |
|---|---|
| `parseTimestamp(iso)` | UTC integer milliseconds |
| `fromObservation(iso, calibration)` | Frozen inclusive window or null |
| `fromEndpoints(earliestIso, latestIso)` | Frozen explicit window |
| `classify(a, b)` | before / after / overlap / undetermined |
| `deltaBounds(a, b)` | Range of B minus A in milliseconds, or null |
| `formatWindow(a)` | ISO UTC earliest/latest or null |

`before` means every possible A timestamp precedes every possible B timestamp, conditional on the supplied bounds. `after` is its inverse. `overlap` means the **uncertainty windows intersect**, including when boundaries touch. It does not establish simultaneous events, actual overlap in activity, or causality. `undetermined` means at least one window is explicitly unknown. Invalid data throws rather than producing a false ordering.

## Classroom example

[Which event happened first?](docs/clock-ordering-lab.md) is a verified two-minute exercise connecting timestamp uncertainty with evidence-grounded reporting.

## Scope and limitations

Strict ISO subset: four-digit years 1970–9999, seconds required, zero to three fractional digits, uppercase T/Z, or explicit numeric offset up to ±14:00 (rejects unknown -00:00). No leap seconds, 24:00, local-time guesses, nanosecond rounding, timezone names, pre-1970 values, or timestamps that normalize beyond the supported UTC range. Adjustment components are bounded to seven days each and must be integer milliseconds. Resulting bounds must also remain representable in the UTC range. Object inputs must contain exactly the documented plain own data properties. This is not a sandbox for untrusted executable JS or proxies.

No clock synchronization, NTP service, live telemetry, system time lookups, file reads, surveillance, data collection, network requests, or system changes. Calibration provenance, correlated error, clock drift between calibrations and the meaning of an event timestamp must be independently established. Delta bounds are conservative under the assumed endpoint ranges, not necessarily tight when uncertainties are correlated. A result is not proof of real-world order or a security certification.

## License and contributions

MIT; see [LICENSE](LICENSE), [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md). Source repository candidate: https://github.com/harsh-h4x/KlepsydraBounds. Registry publication is not asserted.
