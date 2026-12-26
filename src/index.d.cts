export interface TimeWindow {
  readonly earliestMs: number;
  readonly latestMs: number;
}
export interface Calibration {
  readonly offsetMinMs: number;
  readonly offsetMaxMs: number;
  readonly uncertaintyBeforeMs: number;
  readonly uncertaintyAfterMs: number;
}
export type Order = "before" | "after" | "overlap" | "undetermined";
export interface DeltaBounds {
  readonly minMs: number;
  readonly maxMs: number;
}
export interface FormattedWindow {
  readonly earliest: string;
  readonly latest: string;
}
export const MAX_ADJUSTMENT_MS: number;
export function parseTimestamp(iso: string): number;
export function fromObservation(iso: string, calibration: Calibration): TimeWindow;
export function fromObservation(iso: string, calibration: null): null;
export function fromObservation(iso: string, calibration: Calibration | null): TimeWindow | null;
export function fromEndpoints(earliestIso: string, latestIso: string): TimeWindow;
export function classify(a: TimeWindow | null, b: TimeWindow | null): Order;
export function deltaBounds(a: TimeWindow | null, b: TimeWindow | null): DeltaBounds | null;
export function formatWindow(value: TimeWindow): FormattedWindow;
export function formatWindow(value: null): null;
export function formatWindow(value: TimeWindow | null): FormattedWindow | null;
