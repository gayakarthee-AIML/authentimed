import type { ComponentType } from 'react';
import type { VisualizationId } from '../types';
import { AcquisitionMain, AcquisitionSide, IlluminationSide, PlacementSide } from './Hardware';
import { AnomalyMain, AnomalySide } from './Anomaly';
import { CalibrationMain, CalibrationSide } from './Calibration';
import { FinaleMain, IntroMain } from './Hero';
import { FingerprintMain, FingerprintSide } from './Fingerprint';
import { ResultMain, ResultSide } from './Result';
import { SensingMain, SensingSide } from './Sensing';

export interface VizProps { cue: number }
type Viz = { Side?: ComponentType<VizProps>; Main?: ComponentType<VizProps> };

/** `visualization` in the stage configuration picks an entry from this table. */
export const VISUALIZATIONS: Record<VisualizationId, Viz> = {
  intro: { Main: IntroMain },
  placement: { Side: PlacementSide },
  illumination: { Side: IlluminationSide },
  sensing: { Side: SensingSide, Main: SensingMain },
  acquisition: { Side: AcquisitionSide, Main: AcquisitionMain },
  calibration: { Side: CalibrationSide, Main: CalibrationMain },
  fingerprint: { Side: FingerprintSide, Main: FingerprintMain },
  anomaly: { Side: AnomalySide, Main: AnomalyMain },
  result: { Side: ResultSide, Main: ResultMain },
  finale: { Main: FinaleMain },
};
