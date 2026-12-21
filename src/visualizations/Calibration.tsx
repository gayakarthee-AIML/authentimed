import { motion } from 'framer-motion';
import { useState } from 'react';
import { Choice } from '../components/Choice';
import { Reveal } from '../components/Reveal';
import { ADC_MAX, CHANNELS } from '../data/channels';
import { normalize, SIGNAL_FLOOR } from '../data/normalization';
import { SCAN_LONG, SCAN_SHORT } from '../data/simulated';
import { setState, useStore } from '../hooks/store';
import type { NormalizedChannel, RawScan } from '../types';
import type { VizProps } from '.';

const fmt = (n: number) => n.toLocaleString('en-US').replace(/,/g, '\u2009');

export function CalibrationSide({ cue }: VizProps) {
  const exposure = useStore((s) => s.exposure);
  const items = [
    ['Dark reference', 'Reading with the LEDs switched off', <rect key="d" x="3" y="16" width="22" height="12" fill="#6b7a9c" />],
    ['White reference', 'Reading from a stable white surface', <rect key="w" x="4" y="4" width="20" height="24" fill="none" stroke="#eef2fb" strokeWidth="2" />],
    ['Sample', 'Light reflected by the tablet', <rect key="s" x="3" y="8" width="22" height="20" fill="#4c86ff" />],
  ] as const;
  return (
    <>
      <ul className="facts">
        {items.map(([t, d, icon]) => (
          <li key={t} className="flex items-center gap-4">
            <svg width="28" height="30" viewBox="0 0 28 30" className="shrink-0" aria-hidden="true">{icon}</svg>
            <span><b className="font-semibold text-ink">{t}</b><br /><span className="text-soft">{d}</span></span>
          </li>
        ))}
      </ul>
      <Reveal show={cue >= 3} className="mt-auto flex flex-col gap-4">
        <Choice label="Exposure" value={exposure} options={[['long', 'Long exposure'], ['short', 'Shorter exposure']]} onChange={(v) => setState({ exposure: v })} />
        <p className="note">
          {exposure === 'long'
            ? 'FY hits the 16-bit limit, so its true value is unknown and it is rejected.'
            : 'A shorter exposure brings FY back in range. Bands with almost no light stay rejected.'}
        </p>
      </Reveal>
    </>
  );
}

type Phase = 'raw' | 'dark' | 'normal';
const H = 300;
const BASE = 350;
const pitch = 38;
const left = 62;
const px = (counts: number) => (counts / ADC_MAX) * H;

/**
 * One column per channel: outline is the white reference, fill is the sample, grey is the dark level.
 * Dark correction drops every column to the floor; white normalization stretches every outline to 1.
 */
function Columns({ scan, result, phase, shown, picked, onPick }: {
  scan: RawScan; result: NormalizedChannel[]; phase: Phase; shown: number; picked: number; onPick: (i: number) => void;
}) {
  const ease = { duration: 0.9, ease: [0.4, 0, 0.2, 1] as const };
  const ticks = phase === 'normal' ? [0, 0.5, 1].map((v) => [v * H, v.toFixed(1)] as const) : [0, 20000, 40000, 60000].map((v) => [px(v), v ? `${v / 1000}k` : '0'] as const);
  return (
    <svg className="plot" viewBox="0 0 530 420">
      {ticks.map(([y, t]) => (
        <g key={t}>
          <line className="grid" x1={left - 8} x2={left + pitch * 12} y1={BASE - y} y2={BASE - y} />
          <text x={left - 16} y={BASE - y + 5} textAnchor="end" className="small">{t}</text>
        </g>
      ))}
      {phase !== 'normal' && (
        <g>
          <line x1={left - 8} x2={left + pitch * 12} y1={BASE - H} y2={BASE - H} stroke="#f2b24a" strokeDasharray="5 5" />
          <text x={left - 6} y={BASE - H - 9} className="small" style={{ fill: '#f2b24a' }}>16-bit limit, {fmt(ADC_MAX)}</text>
        </g>
      )}
      {CHANNELS.map((c, i) => {
        const x = left + i * pitch + 5;
        const w = pitch - 11;
        const r = result[i];
        const d = scan.dark[i];
        const rejected = phase === 'normal' && r.status !== 'ok';
        const dark = phase === 'raw' ? px(d) : 0;
        const white = phase === 'normal' ? (rejected ? 0 : H) : px(scan.white[i]) - (phase === 'raw' ? 0 : px(d));
        const sample = phase === 'normal' ? (r.value ?? 0) * H : px(scan.sample[i] - d);
        const clip = phase !== 'normal' && r.status === 'saturated';
        return (
          <g key={c.id} className="live" style={{ cursor: 'pointer' }} onClick={() => onPick(i)} onPointerEnter={() => onPick(i)}>
            <rect x={x - 5} width={pitch} y={BASE - H - 4} height={H + 50} fill={i === picked ? '#4c86ff' : 'transparent'} fillOpacity={0.09} />
            <motion.rect x={x} width={w} fill={c.color} initial={{ y: BASE, height: 0 }} animate={{ y: BASE - dark - (shown >= 3 ? sample : 0), height: shown >= 3 ? sample : 0, opacity: rejected ? 0 : 0.92 }} transition={ease} />
            <motion.rect x={x} width={w} fill="#6b7a9c" initial={{ y: BASE, height: 0 }} animate={{ y: BASE - (shown >= 1 ? dark : 0), height: shown >= 1 ? dark : 0 }} transition={ease} />
            <motion.rect x={x} width={w} fill="none" stroke={clip ? '#f2b24a' : '#eef2fb'} strokeWidth={clip ? 2.5 : 1.5} initial={{ y: BASE, height: 0, opacity: 0 }} animate={{ y: BASE - white, height: white, opacity: shown >= 2 && !rejected ? 0.9 : 0 }} transition={ease} />
            {rejected && (
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
                <path d={`M${x} ${BASE - 2}h${w}`} stroke="#f2b24a" strokeWidth="3" />
                <text transform={`translate(${x + w / 2 + 5} ${BASE - 14}) rotate(-90)`} style={{ fill: '#f2b24a', fontSize: 15 }}>{r.status === 'low' ? 'Rejected: low signal' : 'Rejected: saturated'}</text>
              </motion.g>
            )}
            <text className={i === picked ? 'strong small' : 'small'} x={x + w / 2} y={BASE + 20} textAnchor="middle">{c.id}</text>
            <text x={x + w / 2} y={BASE + 37} textAnchor="middle" style={{ fontSize: 12 }}>{c.peak}</text>
          </g>
        );
      })}
      <line className="axis" x1={left - 8} x2={left + pitch * 12} y1={BASE} y2={BASE} />
      <text x={left + pitch * 12} y={BASE + 58} textAnchor="end" className="small">Channel and typical peak wavelength, nm</text>
    </svg>
  );
}

export function CalibrationMain({ cue }: VizProps) {
  const exposure = useStore((s) => s.exposure);
  const [picked, pick] = useState(4);
  const scan = exposure === 'long' ? SCAN_LONG : SCAN_SHORT;
  const result = normalize(scan);
  const r = result[picked];
  const { dark, white, sample } = { dark: scan.dark[picked], white: scan.white[picked], sample: scan.sample[picked] };
  const phase: Phase = cue < 2 ? 'raw' : cue < 3 ? 'dark' : 'normal';
  const Bright = ({ on, children }: { on: boolean; children: string }) => (
    <span style={{ color: on ? '#eef2fb' : '#61708f', transition: 'color .5s' }}>{children}</span>
  );
  return (
    <div className="flex h-full flex-col">
      <Reveal show={cue >= 1} className="flex items-center justify-between gap-6">
        <div className="formula" aria-label="R equals sample minus dark, divided by white minus dark">
          <span>R =</span>
          <span className="frac">
            <span><Bright on>Sample</Bright> <Bright on={cue >= 2}>− Dark</Bright></span>
            <span><Bright on={cue >= 3}>White</Bright> <Bright on={cue >= 2}>− Dark</Bright></span>
          </span>
        </div>
        <p className="note max-w-[30rem] text-right">Calculated separately for each usable channel. Simulated demonstration data, with the dark level enlarged so it can be seen.</p>
      </Reveal>
      <div className="mt-8 grid min-h-0 flex-1 grid-cols-2 gap-10">
        <Reveal show={cue >= 1} className="flex min-h-0 flex-col">
          <h2 className="mb-2 text-[1.4rem] font-semibold">Before: raw counts</h2>
          <div className="min-h-0 flex-1"><Columns scan={scan} result={result} phase="raw" shown={cue >= 1 ? 3 : 0} picked={picked} onPick={pick} /></div>
        </Reveal>
        <Reveal show={cue >= 2} className="flex min-h-0 flex-col">
          <h2 className="mb-2 text-[1.4rem] font-semibold">{phase === 'normal' ? 'After: normalized reflectance' : 'Dark level removed'}</h2>
          <div className="min-h-0 flex-1"><Columns scan={scan} result={result} phase={phase} shown={cue >= 1 ? 3 : 0} picked={picked} onPick={pick} /></div>
        </Reveal>
      </div>
      <Reveal show={cue >= 4} className="mt-4 border-t border-line pt-4 text-[1.4rem]">
        <span className="font-semibold">{CHANNELS[picked].id}, {CHANNELS[picked].peak} nm</span>
        <span className="ml-6 text-soft">
          {r.status === 'saturated'
            ? `White reference reads ${fmt(white)}, the converter's limit. No ratio is calculated.`
            : r.status === 'low'
              ? `White − Dark is only ${fmt(white - dark)} counts, under the ${fmt(SIGNAL_FLOOR)} floor. Dividing by it would amplify noise.`
              : `(${fmt(sample)} − ${fmt(dark)}) ÷ (${fmt(white)} − ${fmt(dark)}) =`}
        </span>
        {r.value !== null && <span className="ml-3 font-semibold">{r.value.toFixed(3)}</span>}
      </Reveal>
    </div>
  );
}
