import { motion } from 'framer-motion';
import { Choice } from '../components/Choice';
import { Reveal } from '../components/Reveal';
import { CHANNELS, gaussian, RGB_CHANNELS } from '../data/channels';
import { PROFILE_A, SCAN_SHORT } from '../data/simulated';
import { setState, useStore } from '../hooks/store';
import type { SpectralChannel } from '../types';
import type { VizProps } from '.';

export function SensingSide({ cue }: VizProps) {
  const bands = useStore((s) => s.bands);
  return (
    <>
      <p className="text-[1.5rem] leading-[1.3] font-semibold">7Semi AS7343<br />14-Channel Spectral Sensor Module</p>
      <Reveal show={cue >= 2} className="mt-auto flex flex-col gap-5">
        <Choice label="Compare sensors" value={bands} options={[['rgb', 'Ordinary RGB'], ['multi', 'AS7343']]} onChange={(v) => setState({ bands: v })} />
        <p className="note">
          {bands === 'multi'
            ? '14 channels are 11 overlapping bands centred in the visible range, one near-infrared band, one clear channel and one flicker channel. The last two are not colour bands.'
            : 'Three broad bands blend many wavelengths together, so different spectra can produce the same RGB reading.'}
        </p>
      </Reveal>
    </>
  );
}

const W = 1000;
const X0 = 20;
const X1 = 980;
const x = (nm: number) => X0 + ((nm - 380) / (900 - 380)) * (X1 - X0);
const TOP = 34;
const MID = 196;
const LOW = 366;

const curve = (c: SpectralChannel) => {
  let d = `M${x(380)} ${MID}`;
  for (let nm = 380; nm <= 900; nm += 4) d += `L${x(nm).toFixed(1)} ${(MID - gaussian(nm, c) * (MID - TOP)).toFixed(1)}`;
  return d;
};

export function SensingMain({ cue }: VizProps) {
  const bands = useStore((s) => s.bands);
  const multi = bands === 'multi';
  const set = multi ? CHANNELS : RGB_CHANNELS;
  const max = Math.max(...SCAN_SHORT.sample);
  // What an RGB sensor would report: the same light summed under its broad curves.
  const value = (c: SpectralChannel, i: number) =>
    multi
      ? SCAN_SHORT.sample[i] / max
      : CHANNELS.reduce((s, m, k) => s + gaussian(m.peak, c) * SCAN_SHORT.sample[k], 0) /
        CHANNELS.reduce((s, m) => s + gaussian(m.peak, c), 0) / max;
  const centre = (c: SpectralChannel) => x(c.peak) + (multi ? (c.id === 'F5' ? -7 : c.id === 'FY' ? 9 : 0) : 0);

  return (
    <>
    <Reveal show={cue >= 2} className="scrim" />
    <Reveal show={cue >= 2} className="absolute inset-x-0 bottom-0 h-[55%]">
      <svg className="plot" viewBox={`0 0 ${W} 432`} key={bands} role="img" aria-label={multi ? 'Twelve filter bands of the AS7343 and the reading in each' : 'Three broad RGB bands and the reading in each'}>
        <text className="strong" x={X0} y="14" style={{ fontSize: 18 }}>{multi ? 'Filter bands on the chip' : 'Filter bands of an RGB sensor'}</text>
        <text x={X1} y="14" textAnchor="end" className="small">{multi ? 'Typical peak and width from the datasheet, heights normalized' : 'Generic RGB sensor, illustrative'}</text>
        {set.map((c, i) => (
          <g key={c.id}>
            <motion.path d={curve(c)} fill={c.color} stroke="none" initial={{ fillOpacity: 0 }} animate={{ fillOpacity: cue >= 2 ? 0.13 : 0 }} transition={{ delay: i * 0.06, duration: 0.5 }} />
            <motion.path d={curve(c)} fill="none" stroke={c.color} strokeWidth="2" pathLength={1} strokeDasharray="1 1" initial={{ strokeDashoffset: 1 }} animate={{ strokeDashoffset: cue >= 2 ? 0 : 1 }} transition={{ delay: i * 0.06, duration: 0.8 }} />
          </g>
        ))}
        <line className="axis" x1={X0} x2={X1} y1={MID} y2={MID} />
        {[400, 500, 600, 700, 800, 900].map((nm) => <text key={nm} x={x(nm)} y={MID + 19} textAnchor={nm === 900 ? 'end' : 'middle'} className="small">{nm}{nm === 900 ? ' nm' : ''}</text>)}

        <text className="strong" x={X0} y={MID + 48} style={{ fontSize: 18 }}>Measured response, one value per band</text>
        <text x={X1} y={MID + 48} textAnchor="end" className="small">Simulated demonstration data</text>
        <line className="axis" x1={X0} x2={X1} y1={LOW} y2={LOW} />
        {set.map((c, i) => {
          const h = Math.max(2, value(c, i) * 92);
          const w = multi ? 13 : 44;
          return (
            <g key={c.id}>
              <motion.rect x={centre(c) - w / 2} width={w} fill={c.color} initial={{ y: LOW, height: 0 }} animate={cue >= 3 ? { y: LOW - h, height: h } : {}} transition={{ delay: i * 0.07, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }} />
              <text className="strong small" x={centre(c) + (c.id === 'F5' ? -6 : c.id === 'FY' ? 7 : 0)} y={LOW + 19} textAnchor="middle">{c.id}</text>
            </g>
          );
        })}
        <text x={X0} y={LOW + 50} className="small">
          {multi ? `Some channels read almost nothing: a white LED emits little light there. ${PROFILE_A.filter((c) => c.status === 'ok').length} of 12 bands are usable here.` : 'Same light, three values.'}
        </text>
      </svg>
    </Reveal>
    </>
  );
}
