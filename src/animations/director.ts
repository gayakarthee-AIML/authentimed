import gsap from 'gsap';
import { STAGES } from '../data/stages';
import { poseOf, rig, userCamera } from './rig';
import type { Rig } from '../types';

let timeline: gsap.core.Timeline | null = null;

const distance = (a: Rig, b: Rig) =>
  (Object.keys(a) as (keyof Rig)[]).reduce((m, k) => Math.max(m, Math.abs(a[k] - b[k])), 0);

/**
 * Plays one stage from its start pose to its end pose and stops there.
 * Works from any current pose, so next, back, jump and replay all share this path.
 */
export function playStage(index: number, reducedMotion: boolean, onCue: (cue: number) => void) {
  timeline?.kill();
  const stage = STAGES[index];
  const { start, end } = poseOf(index);
  gsap.to(userCamera, { az: 0, el: 0, zoom: 1, duration: reducedMotion ? 0 : 0.8, overwrite: true });

  if (reducedMotion) {
    Object.assign(rig, end);
    onCue(stage.cues.length);
    return;
  }

  onCue(0);
  // Nothing is visible, so there is nothing to blend: jump to the start pose behind the curtain.
  if (rig.canvas < 0.02) Object.assign(rig, { ...start, canvas: rig.canvas });
  const blend = distance(rig, start) < 1e-3 ? 0 : 0.8;

  const tl = gsap.timeline();
  timeline = tl;
  if (blend) tl.to(rig, { ...start, duration: blend, ease: 'power2.inOut' }, 0);
  else Object.assign(rig, start);
  for (const s of stage.sequence)
    tl.to(rig, { ...s.to, duration: s.dur, ease: s.ease ?? 'power1.inOut' }, blend + s.at);
  // Graph-only stages do not need to wait for the hidden 3D scene.
  stage.cues.forEach((t, i) => tl.call(onCue, [i + 1], blend + t));
}

export const stopStage = () => {
  timeline?.kill();
  timeline = null;
};
