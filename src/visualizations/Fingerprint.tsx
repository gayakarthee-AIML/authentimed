import { motion } from 'framer-motion';
import { Choice } from '../components/Choice';
import { Reveal } from '../components/Reveal';
import { CHANNELS } from '../data/channels';
import { PROFILE_A, PROFILE_B } from '../data/simulated';
import { setState, useStore } from '../hooks/store';
import type { VizProps } from '.';

export const SERIES = { a: '#4c86ff', b: '#b497ff' };

export function FingerprintSide({ cue }: VizProps) {
  const profile = useStore((s) => s.profile);
  return (
    <Reveal show={cue >= 3} className="mt-auto flex flex-col gap-5">
      <Choice label="Profile shown" value={profile} options={[['both', 'Both'], ['a', 'Tablet A'], ['b', 'Tablet B']]} onChange={(v) => setState({ profile: v })} />
      <p className="note">
        Similar-looking tablets may respond differently, or may not. Whether this device can separate real formulations and coatings has to be established by experiment.
      </p>
    </Reveal>
  );
}

const USABLE = CHANNELS.map((c, i) => ({ c, a: PROFILE_A[i].value, b: PROFILE_B[i].value })).filter(
  (d): d is { c: (typeof CHANNELS)[number]; a: number; b: number } => d.a !== null && d.b !== null,
);
const X = (i: number) => 92 + i * 104;
const Y = (v: number) => 310 - ((v - 0.6) / 0.35) * 262;

export function FingerprintMain({ cue }: VizProps) {
  const profile = useStore((s) => s.profile);
  const path = (k: 'a' | 'b') => USABLE.map((d, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(d[k])}`).join('');
  const show = { a: profile !== 'b', b: profile !== 'a' };
  const biggest = [...USABLE].sort((p, q) => Math.abs(q.a - q.b) - Math.abs(p.a - p.b)).slice(0, 3);
  return (
    <>
      <Reveal show={cue >= 1} className="absolute inset-x-0 top-[39.5%] text-[1.4rem] font-semibold">
        <span className="absolute left-[36%] -translate-x-1/2" style={{ color: '#7ba6ff', opacity: show.a ? 1 : 0.35 }}>Tablet A</span>
        <span className="absolute left-[69.3%] -translate-x-1/2" style={{ color: SERIES.b, opacity: show.b ? 1 : 0.35 }}>Tablet B</span>
      </Reveal>
      <Reveal show={cue >= 1} className="absolute inset-x-0 bottom-0 h-[50%]">
        <svg className="plot" viewBox="0 0 1000 388" role="img" aria-label="Normalized reflectance of two simulated tablets in nine channels">
          <text className="strong" x="60" y="14" style={{ fontSize: 18 }}>Normalized reflectance</text>
          <text className="small" x="960" y="14" textAnchor="end">Simulated profiles, not real medicines. Axis starts at 0.6.</text>
          {[0.6, 0.7, 0.8, 0.9].map((v) => (
            <g key={v}>
              <line className={v === 0.6 ? 'axis' : 'grid'} x1="60" x2="960" y1={Y(v)} y2={Y(v)} />
              <text className="small" x="48" y={Y(v) + 5} textAnchor="end">{v.toFixed(1)}</text>
            </g>
          ))}
          {USABLE.map((d, i) => {
            const gap = Math.abs(d.a - d.b);
            const top = Math.min(Y(d.a), Y(d.b));
            return (
              <g key={d.c.id}>
                <motion.rect x={X(i) - 11} width="22" fill="#f2b24a" initial={{ y: top, height: 0, opacity: 0 }}
                  animate={{ y: top, height: cue >= 3 && profile === 'both' ? gap / 0.35 * 262 : 0, opacity: 0.32 }} transition={{ delay: cue >= 3 ? i * 0.05 : 0, duration: 0.5 }} />
                {biggest.includes(d) && (
                  <motion.text className="small" x={X(i) + 17} y={(Y(d.a) + Y(d.b)) / 2 + 5} style={{ fill: '#f2b24a' }} initial={{ opacity: 0 }} animate={{ opacity: cue >= 3 && profile === 'both' ? 1 : 0 }}>{gap.toFixed(3)}</motion.text>
                )}
                <rect x={X(i) - 15} y={Y(0.6) + 6} width="30" height="4" fill={d.c.color} />
                <text className="strong" x={X(i)} y={Y(0.6) + 30} textAnchor="middle">{d.c.id}</text>
                <text className="small" x={X(i)} y={Y(0.6) + 48} textAnchor="middle">{d.c.peak} nm</text>
              </g>
            );
          })}
          {(['a', 'b'] as const).map((k, n) => (
            <motion.g key={k} animate={{ opacity: show[k] ? 1 : 0.08 }} initial={{ opacity: 0 }}>
              {/* Dotted link only guides the eye: nothing is measured between channels. */}
              <motion.path d={path(k)} fill="none" stroke={SERIES[k]} strokeWidth="1.5" strokeDasharray="2 6" initial={{ opacity: 0 }} animate={{ opacity: cue >= n + 1 ? 0.8 : 0 }} transition={{ delay: 0.8 }} />
              {USABLE.map((d, i) => (
                <motion.circle key={d.c.id} cx={X(i)} fill={SERIES[k]} stroke="#070b15" strokeWidth="2" r="8" initial={{ cy: Y(0.6), opacity: 0 }}
                  animate={cue >= n + 1 ? { cy: Y(d[k]), opacity: 1 } : {}} transition={{ delay: i * 0.06, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} />
              ))}
            </motion.g>
          ))}
          <text className="small" x="60" y="384">F1, F8 and NIR are left out: too little LED light reaches them.</text>
        </svg>
      </Reveal>
    </>
  );
}
