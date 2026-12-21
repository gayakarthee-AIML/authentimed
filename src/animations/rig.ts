import type { Rig, Stage } from '../types';
import { STAGES } from '../data/stages';

export const REST: Rig = {
  tx: 0, ty: 3, tz: 0, az: 0.56, el: 0.25, r: 30, sx: 0, sy: 0,
  canvas: 1, studio: 1, shell: 1, front: 1, lid: 0, explode: 0,
  tablet: 0, tabletY: 7.2, led: 0, rayIn: 0, rayOut: 0, signal: 0, i2c: 0, usbData: 0,
  laptop: 0, mosaic: 0, twins: 0,
  hLed: 0, hTransistor: 0, hResistors: 0, hEsp: 0, hSensor: 0, hUsb: 0, hHolder: 0, hChamber: 0,
};

/** Live values. Tweened by GSAP, read by the scene. Never causes a React render. */
export const rig: Rig = { ...REST };

/** Presenter's own camera adjustments, layered over the scripted camera and cleared on stage change. */
export const userCamera = { az: 0, el: 0, zoom: 1 };

const poses: { start: Rig; end: Rig }[] = [];
STAGES.reduce<Rig>((previous, stage: Stage) => {
  const start = { ...previous, ...stage.start };
  const end = { ...start };
  [...stage.sequence].sort((a, b) => a.at + a.dur - (b.at + b.dur)).forEach((s) => Object.assign(end, s.to));
  poses.push({ start, end });
  return end;
}, REST);

export const poseOf = (stage: number) => poses[stage];

// Lets automated checks compare the live pose with the scripted one. Development only.
if (import.meta.env.DEV) Object.assign(window, { __rig: rig, __poseOf: poseOf });
