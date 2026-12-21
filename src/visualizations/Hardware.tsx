import { motion } from 'framer-motion';
import { Choice } from '../components/Choice';
import { Reveal } from '../components/Reveal';
import { STREAM } from '../data/simulated';
import { setState, useStore } from '../hooks/store';
import { I2C_ADDRESS } from '../data/channels';
import type { VizProps } from '.';

/** Three repeat scans, with and without the holder. The spread of readings makes the point. */
export function PlacementSide({ cue }: VizProps) {
  const rows = [
    { label: 'In the fixed holder', x: [0, 0.6, -0.5], tilt: [0, 0, 0], read: [150, 151.5, 149] },
    { label: 'Placed loosely', x: [-13, 9, 17], tilt: [-9, 6, 13], read: [96, 141, 187] },
  ];
  return (
    <Reveal show={cue >= 3} className="mt-auto">
      <svg className="plot" viewBox="0 0 432 236" role="img" aria-label="Three repeat scans agree when the tablet sits in the holder and spread out when it is placed loosely">
        {rows.map((r, i) => (
          <g key={r.label} transform={`translate(0 ${i * 118})`}>
            <line className="grid" x1="0" x2="432" y1="1" y2="1" />
            <text className="strong" x="0" y="26" style={{ fontSize: 17 }}>{r.label}</text>
            <g transform="translate(66 72)">
              {r.x.map((x, k) => (
                <motion.rect key={k} x={-30} y={-9} width={60} height={18} rx={8} fill="none" stroke={k ? '#7d8dae' : '#eef2fb'} strokeWidth="1.6"
                  initial={{ x: 0, rotate: 0 }} animate={cue >= 3 ? { x, rotate: r.tilt[k] } : {}} transition={{ delay: 0.3 + k * 0.25, duration: 0.7 }} />
              ))}
              <path d={i ? 'M-54 16H54' : 'M-54 16h16l5-12M54 16H38l-5-12M-38 16H38'} fill="none" stroke="#5d6e97" strokeWidth="2" />
            </g>
            <line className="axis" x1="170" x2="425" y1="78" y2="78" />
            {r.read.map((v, k) => (
              <motion.circle key={k} cy={78} r={6} fill="#4c86ff" fillOpacity={0.75}
                initial={{ cx: 297, opacity: 0 }} animate={cue >= 3 ? { cx: 147 + v, opacity: 1 } : {}} transition={{ delay: 0.5 + k * 0.25, duration: 0.7 }} />
            ))}
            <text x="170" y="103">{i ? 'Readings scatter' : 'Readings agree'}</text>
          </g>
        ))}
      </svg>
      <p className="simulated mt-2">Three repeat scans, illustrative.</p>
    </Reveal>
  );
}

export function IlluminationSide({ cue }: VizProps) {
  const on = useStore((s) => s.ledOn);
  return (
    <Reveal show={cue >= 4} className="mt-auto flex flex-col gap-6">
      <Choice label="LED illumination" value={on ? 'on' : 'off'} options={[['on', 'LEDs on'], ['off', 'LEDs off']]} onChange={(v) => setState({ ledOn: v === 'on' })} />
      <p className="note">
        {on
          ? 'The light stays white until it reaches the sensor. The filters that separate bands are on the chip itself.'
          : 'With the LEDs off, the sensor records only background. That reading becomes the dark reference.'}
      </p>
    </Reveal>
  );
}

export function AcquisitionSide({ cue }: VizProps) {
  return (
    <Reveal show={cue >= 2} className="mt-auto">
      <h2 className="mb-3 text-[1.5rem] font-semibold">ESP32 CP2102 Type-C</h2>
      <ul className="facts">
        {['Embedded control', 'I2C communication', 'LED switching', 'Spectral data acquisition', 'Data transmission'].map((t) => <li key={t}>{t}</li>)}
      </ul>
    </Reveal>
  );
}

/** Structured readings arriving line by line. */
export function AcquisitionMain({ cue }: VizProps) {
  const lines = [
    '{',
    '  "simulated": true,',
    `  "sensor": "AS7343", "i2c": "${I2C_ADDRESS}",`,
    '  "counts": {',
    ...[0, 3, 6, 9].map((i) => '    ' + STREAM.slice(i, i + 3).map((s) => `"${s.id}": ${s.counts}`).join(', ') + (i < 9 ? ',' : '')),
    '  }',
    '}',
  ];
  return (
    <Reveal show={cue >= 4} className="readout absolute right-0 top-0 w-[26rem]">
      <p className="simulated mb-2">Simulated demonstration data</p>
      <div className="stream">
        {lines.map((l, i) => (
          <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: cue >= 4 ? 1 : 0 }} transition={{ delay: cue >= 4 ? 0.3 + i * 0.12 : 0, duration: 0.2 }}>{l}</motion.div>
        ))}
      </div>
    </Reveal>
  );
}
