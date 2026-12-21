import { useSyncExternalStore } from 'react';
import type { SampleKind } from '../types';
import { STAGES } from '../data/stages';

export interface State {
  ready: boolean;
  stage: number;
  /** increments on every entry and replay, so visualizations remount cleanly */
  run: number;
  cue: number;
  presenter: boolean;
  ledOn: boolean;
  exposure: 'long' | 'short';
  bands: 'rgb' | 'multi';
  profile: 'a' | 'b' | 'both';
  sample: SampleKind;
}

/** In-stage choices go back to these whenever a stage is entered or replayed. */
const CHOICES = { ledOn: true, exposure: 'long', bands: 'multi', profile: 'both', sample: 'typical' } as const;

let state: State = { ready: false, stage: 0, run: 0, cue: 0, presenter: false, ...CHOICES };
const listeners = new Set<() => void>();

export const getState = () => state;
export const setState = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export const useStore = <T,>(select: (s: State) => T): T =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => select(state),
  );

export const goTo = (stage: number) => {
  const target = Math.max(0, Math.min(STAGES.length - 1, stage));
  if (target !== state.stage) setState({ stage: target, run: state.run + 1, cue: 0, ...CHOICES });
};
export const next = () => goTo(state.stage + 1);
export const previous = () => goTo(state.stage - 1);
export const replay = () => setState({ run: state.run + 1, cue: 0, ...CHOICES });
export const restart = () => (state.stage === 0 ? replay() : goTo(0));

const KINDS: SampleKind[] = ['typical', 'unusual', 'uncertain'];
const cycle = <T,>(list: readonly T[], v: T, d: number) => list[(list.indexOf(v) + d + list.length) % list.length];

/** Up and down arrows step through whatever choice the current stage offers. */
export function cycleChoice(d: 1 | -1) {
  const s = state;
  if (s.stage === 2) setState({ ledOn: !s.ledOn });
  if (s.stage === 3) setState({ bands: s.bands === 'rgb' ? 'multi' : 'rgb' });
  if (s.stage === 5) setState({ exposure: s.exposure === 'long' ? 'short' : 'long' });
  if (s.stage === 6) setState({ profile: cycle(['both', 'a', 'b'] as const, s.profile, d) });
  if (s.stage === 7 || s.stage === 8) setState({ sample: cycle(KINDS, s.sample, d) });
}
