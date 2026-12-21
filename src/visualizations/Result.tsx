import { motion } from 'framer-motion';
import { Choice } from '../components/Choice';
import { Reveal } from '../components/Reveal';
import { CHANNELS } from '../data/channels';
import { anomalyScore, SAMPLES, THRESHOLD } from '../data/featureSpace';
import { usable } from '../data/normalization';
import { SCENARIOS } from '../data/scenarios';
import { REFERENCE_BAND, RESULT_PROFILES } from '../data/simulated';
import { setState, useStore } from '../hooks/store';
import type { SampleKind } from '../types';
import type { VizProps } from '.';
import { KIND_COLOR } from './Anomaly';

const OPTIONS = (Object.keys(SCENARIOS) as SampleKind[]).map((k) => [k, SCENARIOS[k].tab] as const);

export function ResultSide({ cue }: VizProps) {
  const sample = useStore((s) => s.sample);
  return (
    <>
      <Reveal show={cue >= 4}>
        <Choice label="Demonstration scenario" value={sample} options={OPTIONS} onChange={(v) => setState({ sample: v })} />
      </Reveal>
      <p className="lede mt-auto" style={{ fontSize: '1.2rem' }}>
        AuthentiMed is a preliminary optical screening concept. It does not replace laboratory testing or confirm pharmaceutical authenticity.
      </p>
    </>
  );
}

const X = (i: number) => 74 + i * 62;
const Y = (v: number) => 364 - ((v - 0.5) / 0.5) * 330;

export function ResultMain({ cue }: VizProps) {
  const sample = useStore((s) => s.sample);
  const s = SCENARIOS[sample];
  const profile = RESULT_PROFILES[sample];
  const color = KIND_COLOR[sample];
  const score = anomalyScore(SAMPLES[sample]);
  const count = usable(profile);
  const band = REFERENCE_BAND.map((b, i) => ({ b, i })).filter((d) => d.b);
  const area = band.map((d, k) => `${k ? 'L' : 'M'}${X(d.i)} ${Y(d.b!.max)}`).join('') + [...band].reverse().map((d) => `L${X(d.i)} ${Y(d.b!.min)}`).join('') + 'Z';
  const scale = (v: number) => ((v - 0.35) / 0.45) * 100;
  const enough = sample !== 'uncertain';

  return (
    <motion.div className="sheet" initial={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }} animate={cue >= 1 ? { opacity: 1, clipPath: 'inset(0 0 0% 0)' } : {}} transition={{ duration: 1, ease: [0.2, 0.8, 0.2, 1] }}>
      <motion.div key={sample} className="flex items-center gap-8 border-b border-[#1f2a43] px-10 py-8" initial={{ opacity: 0 }} animate={{ opacity: cue >= 3 ? 1 : 0 }} transition={{ duration: 0.6 }}>
        <Mark kind={sample} />
        <div>
          <h2 className="text-[2.9rem] leading-[1.1] font-semibold tracking-[-0.02em]" style={{ fontStretch: '88%' }}>{s.outcome}</h2>
          <p className="lede mt-2 max-w-[48rem]">{s.meaning}</p>
        </div>
      </motion.div>

      <div className="sheet-body grid min-h-0 grid-cols-[1.75fr_1fr]">
        <Reveal show={cue >= 2} className="flex min-h-0 flex-col px-10 pt-6 pb-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-[1.35rem] font-semibold">Normalized spectral profile</h3>
            <span className="flex gap-6 text-[1.08rem] text-soft">
              <span><i className="mr-2 inline-block h-[0.8rem] w-[1.6rem] bg-[#3d5fae66]" />Reference range</span>
              <span><i className="mr-2 inline-block h-[0.8rem] w-[0.8rem] rounded-full" style={{ background: color }} />This scan</span>
            </span>
          </div>
          <div className="min-h-0 flex-1 pt-3">
            <svg className="plot" viewBox="0 0 800 414" role="img" aria-label="Measured channels against the simulated reference range">
              {[0.5, 0.75, 1].map((v) => (
                <g key={v}>
                  <line className={v === 0.5 ? 'axis' : 'grid'} x1="44" x2="786" y1={Y(v)} y2={Y(v)} />
                  <text className="small" x="36" y={Y(v) + 5} textAnchor="end">{v.toFixed(2)}</text>
                </g>
              ))}
              <path d={area} fill="#3d5fae" fillOpacity="0.4" />
              {CHANNELS.map((c, i) => {
                const v = profile[i].value;
                return (
                  <g key={c.id}>
                    {v !== null ? (
                      <motion.circle cx={X(i)} r="7.5" fill={color} stroke="#0a101e" strokeWidth="2" initial={{ cy: Y(0.5), opacity: 0 }} animate={cue >= 2 ? { cy: Y(Math.max(0.5, Math.min(1, v))), opacity: 1 } : {}} transition={{ delay: i * 0.05, duration: 0.6 }} />
                    ) : (
                      <path d={`M${X(i) - 5} ${Y(0.5) - 17}l10 10m0-10l-10 10`} stroke="#6b7a9c" strokeWidth="2" />
                    )}
                    <text className="small strong" x={X(i)} y={Y(0.5) + 21} textAnchor="middle">{c.id}</text>
                  </g>
                );
              })}
              <text className="small" x="44" y={Y(0.5) + 46}>Crosses mark channels with too little signal to use.</text>
            </svg>
          </div>
        </Reveal>

        <Reveal show={cue >= 2} className="border-l border-[#1f2a43] px-9 py-7">
          <dl className="flex h-full flex-col justify-between gap-3">
            <div><dt>Sample identifier</dt><dd>{s.sampleId}</dd></div>
            <div>
              <dt>Measurement quality</dt>
              <dd>{s.quality}</dd>
              <dt className="mt-1">{count} of 12 {s.qualityNote}</dt>
            </div>
            <div>
              <dt>Illustrative anomaly score</dt>
              {enough ? (
                <>
                  <div className="relative mt-5 flex h-[0.5rem]">
                    <span style={{ width: `${scale(THRESHOLD.typical)}%`, background: KIND_COLOR.typical }} />
                    <span style={{ width: `${scale(THRESHOLD.unusual) - scale(THRESHOLD.typical)}%`, background: '#66718a' }} />
                    <span className="flex-1" style={{ background: KIND_COLOR.unusual }} />
                    <motion.i className="absolute -top-[0.55rem] h-[1.6rem] w-[0.35rem] -translate-x-1/2 rounded-full bg-white" initial={{ left: '0%' }} animate={{ left: cue >= 3 ? `${scale(score)}%` : '0%' }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} />
                  </div>
                  <div className="mt-2 flex justify-between text-[1.05rem] text-soft"><span>Typical</span><span>Unusual</span></div>
                </>
              ) : (
                <dd>Not reported</dd>
              )}
            </div>
          </dl>
        </Reveal>
      </div>

      <Reveal show={cue >= 3} className="flex items-baseline justify-between gap-8 border-t border-[#1f2a43] px-10 py-6">
        <p className="text-[1.35rem]"><span className="text-soft">Recommended next action:</span> <span className="font-medium">{s.action}</span></p>
        <p className="simulated shrink-0">Simulated result</p>
      </Reveal>
    </motion.div>
  );
}

/** Shape as well as colour, so the outcome reads for colour-blind viewers. No tick: a tick would imply "genuine". */
const Mark = ({ kind }: { kind: SampleKind }) => (
  <svg viewBox="0 0 64 64" className="h-[5rem] w-[5rem] shrink-0" fill="none" stroke={KIND_COLOR[kind]} strokeWidth="4" aria-hidden="true">
    {kind === 'typical' && <><circle cx="32" cy="32" r="27" /><circle cx="32" cy="32" r="8" fill={KIND_COLOR.typical} /></>}
    {kind === 'unusual' && <><circle cx="27" cy="37" r="22" /><circle cx="54" cy="10" r="7" fill={KIND_COLOR.unusual} /></>}
    {kind === 'uncertain' && <><circle cx="32" cy="32" r="27" strokeDasharray="9 8" /><path d="M20 32h24" /></>}
  </svg>
);
