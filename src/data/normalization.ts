import type { NormalizedChannel, RawScan } from '../types';
import { ADC_MAX } from './channels';

/** White minus dark below this leaves too little signal for a stable ratio. Demonstration value. */
export const SIGNAL_FLOOR = 1500;

/**
 * R = (Sample - Dark) / (White - Dark), per channel.
 * A channel is rejected, never patched, when either reading clipped or when the
 * denominator is too small, zero or negative.
 */
export function normalizeChannel(dark: number, white: number, sample: number): NormalizedChannel {
  if (white >= ADC_MAX || sample >= ADC_MAX) return { status: 'saturated', value: null };
  const span = white - dark;
  if (!Number.isFinite(span) || span < SIGNAL_FLOOR) return { status: 'low', value: null };
  return { status: 'ok', value: Math.max(0, (sample - dark) / span) };
}

export const normalize = (s: RawScan): NormalizedChannel[] =>
  s.dark.map((d, i) => normalizeChannel(d, s.white[i], s.sample[i]));

export const usable = (n: NormalizedChannel[]) => n.filter((c) => c.status === 'ok').length;
