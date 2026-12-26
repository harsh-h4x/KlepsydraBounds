"use strict";
const MIN_TIME = 0;
const MAX_TIME = Date.UTC(9999, 11, 31, 23, 59, 59, 999);
const MAX_ADJUSTMENT_MS = 7 * 24 * 60 * 60 * 1000;
const ISO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})$/;

function int(value, name, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new RangeError(name + " must be a bounded safe integer");
  return value;
}

function fields(value, keys, name) {
  if (value === null || typeof value !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    throw new TypeError(name + " must be a plain data object");
  const actual = Reflect.ownKeys(value);
  if (actual.length !== keys.length || !actual.every(k => keys.includes(k)))
    throw new TypeError(name + " must contain exactly " + keys.join(", "));
  const data = Object.create(null);
  for (const key of keys) {
    const desc = Object.getOwnPropertyDescriptor(value, key);
    if (!desc || !Object.prototype.hasOwnProperty.call(desc, "value"))
      throw new TypeError(name + " must contain data fields only");
    data[key] = desc.value;
  }
  return data;
}

function parseTimestamp(iso) {
  if (typeof iso !== "string" || iso.length < 20 || iso.length > 29)
    throw new TypeError("timestamp must be a bounded ISO string");
  const match = ISO.exec(iso);
  if (!match || match[0] !== iso) throw new RangeError("timestamp must contain date, time, seconds, and explicit zone");
  const [, y, m, d, h, min, s, f, zone] = match;
  const year = Number(y), month = Number(m), day = Number(d);
  const hour = Number(h), minute = Number(min), second = Number(s);
  const ms = Number((f || "").padEnd(3, "0"));
  int(year, "year", 1970, 9999); int(month, "month", 1, 12);
  int(day, "day", 1, 31); int(hour, "hour", 0, 23);
  int(minute, "minute", 0, 59); int(second, "second", 0, 59);
  const base = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  const date = new Date(base);
  if (date.getUTCDate() !== day || date.getUTCMonth() !== month - 1)
    throw new RangeError("invalid calendar date");
  let offset = 0;
  if (zone !== "Z") {
    if (zone === "-00:00") throw new RangeError("unknown local offset is not accepted");
    const zh = int(Number(zone.slice(1, 3)), "offset hour", 0, 14);
    const zm = int(Number(zone.slice(4)), "offset minute", 0, 59);
    if (zh === 14 && zm !== 0) throw new RangeError("offset exceeds 14 hours");
    offset = (zh * 60 + zm) * 60000 * (zone[0] === "-" ? -1 : 1);
  }
  return int(base - offset, "UTC timestamp", MIN_TIME, MAX_TIME);
}

function window(earliest, latest) {
  int(earliest, "earliestMs", MIN_TIME, MAX_TIME);
  int(latest, "latestMs", MIN_TIME, MAX_TIME);
  if (earliest > latest) throw new RangeError("earliest must not exceed latest");
  return Object.freeze({ earliestMs: earliest, latestMs: latest });
}

// offset is reported clock reading minus reference UTC; positive means fast.
function fromObservation(iso, calibration) {
  const observed = parseTimestamp(iso);
  if (calibration === null) return null;
  const c = fields(calibration, ["offsetMinMs", "offsetMaxMs", "uncertaintyBeforeMs", "uncertaintyAfterMs"], "calibration");
  const min = int(c.offsetMinMs, "offsetMinMs", -MAX_ADJUSTMENT_MS, MAX_ADJUSTMENT_MS);
  const max = int(c.offsetMaxMs, "offsetMaxMs", -MAX_ADJUSTMENT_MS, MAX_ADJUSTMENT_MS);
  const before = int(c.uncertaintyBeforeMs, "uncertaintyBeforeMs", 0, MAX_ADJUSTMENT_MS);
  const after = int(c.uncertaintyAfterMs, "uncertaintyAfterMs", 0, MAX_ADJUSTMENT_MS);
  if (min > max) throw new RangeError("offsetMinMs must not exceed offsetMaxMs");
  return window(observed - max - before, observed - min + after);
}

function fromEndpoints(earliestIso, latestIso) {
  return window(parseTimestamp(earliestIso), parseTimestamp(latestIso));
}

function checkedWindow(value) {
  if (value === null) return null;
  const w = fields(value, ["earliestMs", "latestMs"], "window");
  return window(w.earliestMs, w.latestMs);
}

function classify(a, b) {
  const left = checkedWindow(a), right = checkedWindow(b);
  if (left === null || right === null) return "undetermined";
  if (left.latestMs < right.earliestMs) return "before";
  if (left.earliestMs > right.latestMs) return "after";
  return "overlap";
}

function deltaBounds(a, b) {
  const left = checkedWindow(a), right = checkedWindow(b);
  if (left === null || right === null) return null;
  return Object.freeze({
    minMs: right.earliestMs - left.latestMs,
    maxMs: right.latestMs - left.earliestMs
  });
}

function formatWindow(value) {
  const w = checkedWindow(value);
  if (w === null) return null;
  return Object.freeze({
    earliest: new Date(w.earliestMs).toISOString(),
    latest: new Date(w.latestMs).toISOString()
  });
}

module.exports = { MAX_ADJUSTMENT_MS, parseTimestamp, fromObservation, fromEndpoints, classify, deltaBounds, formatWindow };
