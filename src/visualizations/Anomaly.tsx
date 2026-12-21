import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { Choice } from '../components/Choice';
import { Reveal } from '../components/Reveal';
import { anomalyScore, classify, contour, REFERENCE, SAMPLES, SPACE, THRESHOLD, type Point } from '../data/featureSpace';
import { setState, useStore } from '../hooks/store';
import type { SampleKind } from '../types';
import type { VizProps } from '.';

export const KIND_COLOR: Record<SampleKind, string> = { typical: '#4c86ff', unusual: '#f2b24a', uncertain: '#c3cbdd' };
const VERDICT: Record<SampleKind, string> = { typical: 'Within reference range', unusual: 'Unusual response', uncertain: 'Uncertain' };
export const KIND_OPTIONS = [['typical', 'Typical'], ['unusual', 'Unusual'], ['uncertain', 'Uncertain']] as const;

export function AnomalySide({ cue }: VizProps) {
  const sample = useStore((s) => s.sample);
  return (
    <Reveal show={cue >= 4} className="mt-auto flex flex-col gap-5">
      <Choice label="New sample" value={sample} options={KIND_OPTIONS} onChange={(v) => setState({ sample: v })} />
      <p className="note">
        Proposed tools: Python and scikit-learn. Isolation Forest is a candidate algorithm. It has not been finalized, trained on real scans or validated.
      </p>
    </Reveal>
  );
}

const STEPS = ['Reference sample collection', 'Calibration', 'Feature extraction', 'Model training', 'New sample', 'Anomaly score'];
const S = 84;
const X = (v: number) => 34 + v * S;
const Y = (v: number) => 10 + (SPACE.h - v) * S * 0.8;
const pt = (p: Point): Point => [X(p[0]), Y(p[1])];

export function AnomalyMain({ cue }: VizProps) {
  const sample = useStore((s) => s.sample);
  const lines = useMemo(() => {
    const d = (level: number) => contour(level).map(([a, b]) => `M${pt(a)}L${pt(b)}`).join('');
    return { inner: d(THRESHOLD.typical), outer: d(THRESHOLD.unusual) };
  }, []);
  const at = SAMPLES[sample];
  const score = anomalyScore(at);
  const kind = classify(score);
  const [sx, sy] = pt(at);
  const done = [0, 3, 4, 5, 6][cue] ?? 6;
  const gauge = (s: number) => 460 - ((s - 0.35) / 0.45) * 430;
  return (
    <div className="flex h-full flex-col">
      <ol className="pipeline" aria-label="Proposed machine learning pipeline">
        {STEPS.map((s, i) => <li key={s} className={i < done ? 'on' : ''} style={{ transitionDelay: `${i * 0.08}s` }}>{s}</li>)}
      </ol>
      <Reveal show={cue >= 1} className="mt-7 min-h-0 flex-1">
        <svg className="plot" viewBox="0 0 1110 530" role="img" aria-label={`Feature space with reference samples. The selected sample is ${VERDICT[kind].toLowerCase()}.`}>
          <defs>
            <clipPath id="space"><rect x={X(0)} y={Y(SPACE.h)} width={S * SPACE.w} height={Y(0) - Y(SPACE.h)} /></clipPath>
          </defs>
          <path className="axis" d={`M${X(0)} ${Y(SPACE.h)}V${Y(0)}H${X(SPACE.w)}`} fill="none" />
          <text x={X(SPACE.w)} y={Y(0) + 24} textAnchor="end">Optical feature 1</text>
          <text transform={`translate(${X(0) - 14} ${Y(SPACE.h)}) rotate(-90)`} textAnchor="end">Optical feature 2</text>
          <text x={X(0)} y={Y(0) + 24}>Simplified 2D view of many dimensions. Simulated points.</text>

          <g clipPath="url(#space)">
            <motion.path d={lines.outer} fill="none" stroke="#f2b24a" strokeWidth="2" strokeDasharray="7 6" initial={{ opacity: 0 }} animate={{ opacity: cue >= 2 ? 0.95 : 0 }} transition={{ duration: 0.9 }} />
            <motion.path d={lines.inner} fill="none" stroke="#4c86ff" strokeWidth="2" initial={{ opacity: 0 }} animate={{ opacity: cue >= 2 ? 0.95 : 0 }} transition={{ duration: 0.9, delay: 0.25 }} />
          </g>
          {REFERENCE.map((p, i) => (
            <motion.circle key={i} cx={X(p[0])} cy={Y(p[1])} fill="#7e9be0" fillOpacity="0.62" initial={{ r: 0 }} animate={{ r: cue >= 1 ? 4.2 : 0 }} transition={{ delay: (i % 40) * 0.018, duration: 0.35 }} />
          ))}
          <Reveal2 show={cue >= 2}>
            <text className="strong" x={X(1.0)} y={Y(5.5)}>Known reference samples</text>
            <line className="axis" x1={X(2.1)} y1={Y(5.4)} x2={X(3.4)} y2={Y(3.7)} />
            <line x1={X(7.1)} y1={Y(5.45)} x2={X(6.0)} y2={Y(4.75)} stroke="#f2b24a" strokeOpacity="0.6" />
            <text x={X(6.9)} y={Y(5.6)} style={{ fill: '#f2b24a' }}>Conceptual anomaly threshold</text>
          </Reveal2>

          {/* The other two examples stay as faint outlines so the audience can compare positions. */}
          {cue >= 4 && (Object.keys(SAMPLES) as SampleKind[]).filter((k) => k !== sample).map((k) => {
            const [x, y] = pt(SAMPLES[k]);
            return <circle key={k} cx={x} cy={y} r="8" fill="none" stroke={KIND_COLOR[k]} strokeOpacity="0.5" strokeWidth="1.5" />;
          })}
          {cue >= 3 && (
            <g key={sample}>
              <motion.line x1={X(SPACE.w)} y1={Y(6.4)} stroke={KIND_COLOR[kind]} strokeOpacity="0.45" strokeWidth="1.5" initial={{ x2: X(SPACE.w), y2: Y(6.4) }} animate={{ x2: sx, y2: sy, opacity: [1, 1, 0] }} transition={{ duration: 1.1, ease: [0.3, 0, 0.2, 1], opacity: { times: [0, 0.75, 1], duration: 1.5 } }} />
              <motion.circle r="10" fill="#fff" stroke="#070b15" strokeWidth="2" initial={{ cx: X(SPACE.w), cy: Y(6.4) }} animate={{ cx: sx, cy: sy, fill: cue >= 4 ? KIND_COLOR[kind] : '#ffffff' }} transition={{ duration: 1.1, ease: [0.3, 0, 0.2, 1], fill: { delay: 1.1, duration: 0.3 } }} />
              <motion.circle cx={sx} cy={sy} fill="none" stroke={KIND_COLOR[kind]} strokeWidth="2" initial={{ r: 10, opacity: 0 }} animate={cue >= 4 ? { r: 24, opacity: 1 } : {}} transition={{ delay: 0.9, duration: 0.4 }} />
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: cue >= 4 ? 1 : 0 }} transition={{ delay: 1.1 }}>
                <text className="strong" x={sx + 34} y={sy + 7} style={{ fontSize: 21, paintOrder: 'stroke', stroke: '#070b15', strokeWidth: 7 }}>{VERDICT[kind]}</text>
              </motion.g>
            </g>
          )}

          {/* score scale */}
          <Reveal2 show={cue >= 2}>
            <g transform="translate(985 14)">
              <text className="strong" x="-22" y="0">Anomaly score</text>
              <line x1="0" x2="0" y1={gauge(0.8)} y2={gauge(THRESHOLD.unusual)} stroke="#f2b24a" strokeWidth="5" />
              <line x1="0" x2="0" y1={gauge(THRESHOLD.unusual)} y2={gauge(THRESHOLD.typical)} stroke="#c3cbdd" strokeWidth="5" />
              <line x1="0" x2="0" y1={gauge(THRESHOLD.typical)} y2={gauge(0.35)} stroke="#4c86ff" strokeWidth="5" />
              <text x="26" y={gauge(0.76)}>Unusual</text>
              <text x="26" y={gauge(0.535)}>Uncertain</text>
              <text x="26" y={gauge(0.38)}>Typical</text>
              {cue >= 4 && (
                <motion.g initial={{ y: gauge(0.35) }} animate={{ y: gauge(score) }} transition={{ delay: 1, duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}>
                  <path d="M-8 0l-14-8v16z" fill="#fff" />
                </motion.g>
              )}
              <text className="small" x="-22" y="482">Illustrative scale</text>
            </g>
          </Reveal2>
        </svg>
      </Reveal>
    </div>
  );
}

const Reveal2 = ({ show, children }: { show: boolean; children: React.ReactNode }) => (
  <motion.g initial={{ opacity: 0 }} animate={{ opacity: show ? 1 : 0 }} transition={{ duration: 0.6 }}>{children}</motion.g>
);
