/** Every independently controllable part of the device. A CAD export maps its nodes onto these ids. */
export type PartId =
  | 'base' | 'walls' | 'deck' | 'lid' | 'chamber' | 'chamberFront' | 'mounts'
  | 'holder' | 'tablet' | 'sensor' | 'ledL' | 'ledR'
  | 'driver' | 'transistor' | 'resistors' | 'esp32' | 'usb' | 'reference';

/**
 * The rig is one flat bag of numbers. GSAP tweens it; the 3D scene reads it every frame.
 * A stage is therefore fully described by numbers, which is what makes replay and
 * backwards navigation reset correctly.
 */
export interface Rig {
  // camera, spherical around a target
  tx: number; ty: number; tz: number; az: number; el: number; r: number;
  /** where the target lands on screen, as a fraction of width / height from centre */
  sx: number; sy: number;
  /** 3D layer opacity. At 0 rendering is skipped completely. */
  canvas: number;
  studio: number;
  shell: number;
  front: number;
  lid: number;
  explode: number;
  tablet: number;
  tabletY: number;
  led: number;
  rayIn: number;
  rayOut: number;
  signal: number;
  i2c: number;
  usbData: number;
  laptop: number;
  mosaic: number;
  twins: number;
  hLed: number; hTransistor: number; hResistors: number; hEsp: number;
  hSensor: number; hUsb: number; hHolder: number; hChamber: number;
}

export interface Step {
  /** seconds from the start of the sequence */
  at: number;
  dur: number;
  to: Partial<Rig>;
  ease?: string;
}

export interface Annotation {
  anchor: string;
  title: string;
  detail?: string;
  /** label position as a fraction of the screen */
  x: number;
  y: number;
  cue: number;
  /** a tag sits directly on its anchor and has no leader line */
  tag?: boolean;
}

export type VisualizationId =
  | 'intro' | 'placement' | 'illumination' | 'sensing' | 'acquisition'
  | 'calibration' | 'fingerprint' | 'anomaly' | 'result' | 'finale';

export interface Stage {
  id: number;
  name: string;
  title: string;
  /** narration for the presenter and screen readers; not drawn on screen */
  explanation: string;
  /** full-width stages place their own text */
  layout: 'side' | 'free';
  visibleParts: PartId[] | 'all';
  highlighted: PartId[];
  /** overrides applied on top of the previous stage's final pose */
  start?: Partial<Rig>;
  sequence: Step[];
  /** times at which on-screen content is revealed; cue n is reached at cues[n-1] */
  cues: number[];
  annotations: Annotation[];
  visualization: VisualizationId;
  navigation: { next: string | null };
}

export interface SpectralChannel {
  id: string;
  /** typical peak wavelength, nm */
  peak: number;
  /** typical full width at half maximum, nm */
  fwhm: number;
  color: string;
}

export type ChannelStatus = 'ok' | 'low' | 'saturated';

export interface RawScan {
  dark: number[];
  white: number[];
  sample: number[];
}

export interface NormalizedChannel {
  status: ChannelStatus;
  /** null whenever the ratio would not be trustworthy */
  value: number | null;
}

export type SampleKind = 'typical' | 'unusual' | 'uncertain';
