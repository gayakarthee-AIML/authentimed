/**
 * SIMULATED DEMONSTRATION DATA. Nothing in this file is a real measurement.
 *
 * To show real scans, replace `scan()` with your exported readings: three arrays
 * (dark, white, sample) of raw counts in the channel order of data/channels.ts.
 * Everything downstream (correction, masking, graphs) is computed from those arrays.
 */
import type { RawScan } from '../types';
import { ADC_MAX, CHANNELS } from './channels';
import { normalize } from './normalization';
import { seededNormal } from './random';

/**
 * Light reaching each channel from a white surface, in counts before clipping.
 * Shaped like a phosphor white LED: blue peak, broad yellow hump, almost nothing
 * below 420 nm or beyond 730 nm. That is why F1, F8 and NIR end up unusable.
 */
const WHITE = [620, 5200, 38800, 14200, 24800, 31200, 79000, 47200, 27900, 14600, 1180, 260];
/** Background level. Deliberately larger than a sealed chamber should give, so it can be seen on a graph. */
const DARK = [3120, 2980, 3640, 3210, 3480, 3390, 4120, 3890, 3520, 3260, 3050, 3410];

const REFLECTANCE_A = [0.62, 0.71, 0.775, 0.815, 0.855, 0.875, 0.88, 0.892, 0.9, 0.905, 0.9, 0.88];
const REFLECTANCE_B = [0.6, 0.665, 0.715, 0.768, 0.842, 0.881, 0.879, 0.868, 0.846, 0.858, 0.87, 0.86];
const REFLECTANCE_UNUSUAL = [0.5, 0.548, 0.622, 0.701, 0.79, 0.832, 0.838, 0.8, 0.752, 0.771, 0.8, 0.8];

function scan(reflectance: number[], seed: number, exposure = 1, noise = 0.0035): RawScan {
  const n = seededNormal(seed);
  const clip = (v: number) => Math.max(0, Math.min(ADC_MAX, Math.round(v)));
  const dark = DARK.map((d) => clip(d * (0.4 + 0.6 * exposure) + n() * 25));
  const white = WHITE.map((w, i) => clip(dark[i] + w * exposure * (1 + n() * 0.002)));
  const sample = WHITE.map((w, i) => clip(dark[i] + w * exposure * reflectance[i] * (1 + n() * noise)));
  return { dark, white, sample };
}

/** Stage 05 starts with an over-exposed scan on purpose: FY clips at the ADC limit. */
export const SCAN_LONG = scan(REFLECTANCE_A, 11, 1);
export const SCAN_SHORT = scan(REFLECTANCE_A, 11, 0.6);

export const PROFILE_A = normalize(scan(REFLECTANCE_A, 21, 0.6));
export const PROFILE_B = normalize(scan(REFLECTANCE_B, 22, 0.6));

/** Reference scans of one simulated product, used for the reference band in stage 08. */
const referenceScans = Array.from({ length: 40 }, (_, i) =>
  normalize(scan(REFLECTANCE_A, 100 + i, 0.6, 0.011)),
);

export const REFERENCE_BAND = CHANNELS.map((_, c) => {
  const v = referenceScans.map((s) => s[c].value).filter((x): x is number => x !== null);
  if (!v.length) return null;
  return { min: Math.min(...v), max: Math.max(...v), mean: v.reduce((a, b) => a + b, 0) / v.length };
});

export const RESULT_PROFILES = {
  typical: normalize(scan(REFLECTANCE_A, 31, 0.6)),
  unusual: normalize(scan(REFLECTANCE_UNUSUAL, 32, 0.6)),
  // An under-lit scan: most channels fall below the signal floor.
  uncertain: normalize(scan(REFLECTANCE_A, 33, 0.055, 0.05)),
};

/** What the ESP32 streams in stage 04. */
export const STREAM = CHANNELS.map((c, i) => ({ id: c.id, counts: SCAN_SHORT.sample[i] }));
