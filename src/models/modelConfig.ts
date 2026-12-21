/**
 * The contract between the device model and the rest of the application.
 *
 * Swap the procedural model for a CAD export by setting `source: 'glb'` and pointing
 * `url` at the file. Everything else (stages, light, annotations, exploded view)
 * keeps working because it only refers to the part ids and anchors below.
 * See "Replacing the conceptual model" in the README.
 */
import type { PartId, Rig } from '../types';

export type Vec3 = [number, number, number];

/** 1 unit = 1 cm. The device sits on y = 0, is centred on x and z, and its front faces +z. */
export const MODEL: {
  source: 'procedural' | 'glb';
  url: string;
  scale: number;
  position: Vec3;
  rotation: Vec3;
  /** part id -> object name inside the GLB. Parts missing from the file are skipped. */
  nodes: Partial<Record<PartId, string>>;
} = {
  source: 'procedural',
  url: './models/device.glb',
  scale: 1,
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  nodes: {
    base: 'base', walls: 'walls', deck: 'deck', lid: 'lid', chamber: 'chamber',
    chamberFront: 'chamberFront', mounts: 'mounts', holder: 'holder', tablet: 'tablet',
    sensor: 'sensor', ledL: 'ledL', ledR: 'ledR', driver: 'driver', transistor: 'transistor',
    resistors: 'resistors', esp32: 'esp32', usb: 'usb', reference: 'reference',
  },
};

/** Hinge line of the lid: runs along x through this point. */
export const HINGE: Vec3 = [0, 5.75, -3.75];
export const LID_OPEN = -1.95;

/** Centre of the optical chamber on the x axis. */
export const CX = -1.8;

interface PartBehaviour {
  /** offset at full explosion */
  explode: Vec3;
  /** 0..0.4, later parts leave later */
  delay: number;
  hinged?: boolean;
  highlight?: keyof Rig;
  /** rig value that fades the part */
  fade?: keyof Rig;
  /** never fades below this, so the lid stays visible in the x-ray view */
  fadeFloor?: number;
}

export const PARTS: Record<PartId, PartBehaviour> = {
  base: { explode: [0, 0, 0], delay: 0, fade: 'shell' },
  walls: { explode: [0, 0, 0], delay: 0, fade: 'shell' },
  deck: { explode: [1.6, 6.6, 0], delay: 0, fade: 'shell', fadeFloor: 0.3 },
  lid: { explode: [-0.6, 6.6, 0], delay: 0, hinged: true, fade: 'shell', fadeFloor: 0.3 },
  sensor: { explode: [-0.6, 4, 0], delay: 0.1, hinged: true, highlight: 'hSensor' },
  chamber: { explode: [0, 0, 0], delay: 0, highlight: 'hChamber' },
  chamberFront: { explode: [0, 0, 0], delay: 0, fade: 'front' },
  mounts: { explode: [0, 0, 0], delay: 0 },
  holder: { explode: [0, 1.2, 0], delay: 0.2, highlight: 'hHolder' },
  tablet: { explode: [0, 2.4, 0], delay: 0.2, fade: 'tablet' },
  ledL: { explode: [-1.4, 2.8, 0], delay: 0.15, highlight: 'hLed' },
  ledR: { explode: [0.8, 2.8, 0], delay: 0.15, highlight: 'hLed' },
  driver: { explode: [3.4, 5.2, 0], delay: 0.1 },
  transistor: { explode: [3.4, 5.2, 0], delay: 0.1, highlight: 'hTransistor' },
  resistors: { explode: [3.4, 5.2, 0], delay: 0.1, highlight: 'hResistors' },
  esp32: { explode: [3.4, 2.6, 1.2], delay: 0.2, highlight: 'hEsp' },
  usb: { explode: [3.4, 2.6, 1.2], delay: 0.2, highlight: 'hUsb' },
  reference: { explode: [0, 0, 3.4], delay: 0.25 },
};

/**
 * Points in the assembled device that annotations, wires and light refer to.
 * Each one belongs to a part and moves with it. In a GLB, an empty named
 * `anchor_<name>` overrides the position given here.
 */
export const ANCHORS: Record<string, { part: PartId; at: Vec3 }> = {
  chip: { part: 'sensor', at: [CX, 4.86, 0] },
  sensor: { part: 'sensor', at: [CX + 0.8, 5.05, 0.8] },
  sensorPins: { part: 'sensor', at: [CX + 0.95, 5.12, 0] },
  tablet: { part: 'tablet', at: [CX, 1.72, 0] },
  chamberTop: { part: 'chamber', at: [-4.2, 5.2, 3.2] },
  ledL: { part: 'ledL', at: [CX - 2.05, 3.55, 0] },
  ledR: { part: 'ledR', at: [CX + 2.05, 3.55, 0] },
  ledLTail: { part: 'ledL', at: [CX - 2.75, 4.35, 0] },
  ledRTail: { part: 'ledR', at: [CX + 2.75, 4.35, 0] },
  transistor: { part: 'transistor', at: [2.95, 4.35, -0.55] },
  resistors: { part: 'resistors', at: [4.15, 4.12, -0.2] },
  driverOut: { part: 'driver', at: [2.45, 3.92, -0.9] },
  driverIn: { part: 'driver', at: [4.1, 3.72, 0.5] },
  esp32: { part: 'esp32', at: [4.5, 1.8, 0.9] },
  espI2c: { part: 'esp32', at: [2.3, 1.75, -0.5] },
  espGpio: { part: 'esp32', at: [4.4, 1.75, 0.2] },
  usb: { part: 'usb', at: [3.35, 1.76, 4.1] },
};
