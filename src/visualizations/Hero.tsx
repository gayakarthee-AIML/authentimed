import { AnimatePresence, motion } from 'framer-motion';
import { Reveal } from '../components/Reveal';
import { STAGES } from '../data/stages';
import { next, useStore } from '../hooks/store';
import type { VizProps } from '.';

/** The product name sits behind the 3D layer, so the device rises in front of its own name. */
export function Behind() {
  const stage = useStore((s) => s.stage);
  const cue = useStore((s) => s.cue);
  const show = (stage === 0 && cue >= 1) || (stage === 9 && cue >= 3);
  return (
    <div className="behind" aria-hidden="true">
      <AnimatePresence>
        {show && (
          <motion.div
            key={stage}
            className="giant"
            style={{ position: 'absolute', left: '50%', top: stage === 0 ? '10.5%' : '15%', x: '-50%' }}
            initial={{ opacity: 0, y: '6%', letterSpacing: '-0.02em' }}
            animate={{ opacity: 1, y: '0%', letterSpacing: '-0.045em' }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
          >
            {STAGES[0].title}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function IntroMain({ cue }: VizProps) {
  return (
    <>
      <h1 className="sr-only">AuthentiMed</h1>
      <div className="intro-copy absolute left-[3.6rem] bottom-[8.6rem] w-[31rem]">
        <Reveal show={cue >= 2}>
          <p className="headline" style={{ fontSize: '2.9rem' }}>{STAGES[0].explanation}</p>
          <p className="lede mt-5">An affordable, AI-assisted multispectral medicine screening device.</p>
        </Reveal>
      </div>
      <div className="intro-more absolute right-[3.6rem] bottom-[8.6rem] flex flex-col items-end gap-8 text-right">
        <ul className="text-[1.6rem] leading-[1.5] font-medium">
          {['Multispectral', 'Non-destructive', 'AI-assisted'].map((t, i) => (
            <motion.li key={t} initial={{ opacity: 0 }} animate={{ opacity: cue >= 3 ? 1 : 0 }} transition={{ delay: cue >= 3 ? i * 0.22 : 0, duration: 0.6 }}>{t}</motion.li>
          ))}
        </ul>
        <Reveal show={cue >= 4}>
          <button type="button" className="cta" onClick={next}>{STAGES[0].navigation.next}</button>
        </Reveal>
      </div>
    </>
  );
}

const PIPELINE = ['Controlled Illumination', 'Multispectral Sensing', 'Embedded Processing', 'Machine Learning', 'Screening Insights'];
const ADVANTAGES = ['Affordable hardware architecture', 'Non-destructive optical screening', 'Accessible point-of-use operation'];

export function FinaleMain({ cue }: VizProps) {
  return (
    <>
      <Reveal show={cue >= 1} className="absolute inset-x-0 top-[5rem] text-center">
        <h1 className="headline">{STAGES[9].title}</h1>
      </Reveal>
      <div className="finale absolute inset-x-[8rem] bottom-[7.6rem] flex flex-col gap-7">
        <Reveal show={cue >= 4}>
          <ul className="flex justify-between text-[1.45rem] font-medium">
            {ADVANTAGES.map((a) => <li key={a}>{a}</li>)}
          </ul>
        </Reveal>
        <ol className="pipeline" aria-label="Technology pipeline">
          {PIPELINE.map((p, i) => (
            <motion.li key={p} className={cue >= 2 ? 'on' : ''} initial={{ opacity: 0 }} animate={{ opacity: cue >= 2 ? 1 : 0 }} transition={{ delay: cue >= 2 ? i * 0.16 : 0, duration: 0.5 }}>{p}</motion.li>
          ))}
        </ol>
      </div>
    </>
  );
}
