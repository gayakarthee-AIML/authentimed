/** Stage 08 wording. SIMULATED scenarios; identifiers are placeholders, not real products. */
import type { SampleKind } from '../types';

export interface Scenario {
  tab: string;
  outcome: string;
  meaning: string;
  sampleId: string;
  quality: string;
  qualityNote: string;
  action: string;
}

export const SCENARIOS: Record<SampleKind, Scenario> = {
  typical: {
    tab: 'Within range',
    outcome: 'Within Reference Range',
    meaning: 'The measured optical profile is consistent with the selected reference distribution.',
    sampleId: 'DEMO-0001',
    quality: 'Sufficient',
    qualityNote: 'channels above the signal floor',
    action: 'Record the scan. Continue routine visual, packaging and batch checks.',
  },
  unusual: {
    tab: 'Unusual',
    outcome: 'Unusual Response',
    meaning:
      'The measured optical profile differs from the reference distribution and may require further investigation.',
    sampleId: 'DEMO-0002',
    quality: 'Sufficient',
    qualityNote: 'channels above the signal floor',
    action: 'Set the sample aside, repeat the scan, then refer it for laboratory testing.',
  },
  uncertain: {
    tab: 'Inconclusive',
    outcome: 'Inconclusive',
    meaning: 'Measurement quality or reference information is insufficient for a reliable screening result.',
    sampleId: 'DEMO-0003',
    quality: 'Insufficient',
    qualityNote: 'channels above the signal floor',
    action: 'Check tablet placement and lid closure, recalibrate, then scan again.',
  },
};
