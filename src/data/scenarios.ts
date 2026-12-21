/** Stage 08 wording. SIMULATED scenarios; identifiers are placeholders, not real products. */
import type { SampleKind } from '../types';

export interface Scenario {
  tab: string;
  outcome: string;
  sampleId: string;
  quality: string;
  action: string;
}

export const SCENARIOS: Record<SampleKind, Scenario> = {
  typical: {
    tab: 'Within range',
    outcome: 'Within Reference Range',
    sampleId: 'DEMO-0001',
    quality: 'Sufficient',
    action: 'Continue routine checks',
  },
  unusual: {
    tab: 'Unusual',
    outcome: 'Unusual Response',
    sampleId: 'DEMO-0002',
    quality: 'Sufficient',
    action: 'Rescan, then send for laboratory testing',
  },
  uncertain: {
    tab: 'Inconclusive',
    outcome: 'Inconclusive',
    sampleId: 'DEMO-0003',
    quality: 'Insufficient',
    action: 'Reposition, recalibrate and rescan',
  },
};
