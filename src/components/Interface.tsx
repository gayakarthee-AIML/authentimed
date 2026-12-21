import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Expand, MonitorPlay, RotateCcw, Shrink, SkipBack } from 'lucide-react';
import { STAGES } from '../data/stages';
import { toggleFullscreen, useFullscreen } from '../hooks/environment';
import { goTo, next, previous, replay, restart, setState, useStore } from '../hooks/store';
import { VISUALIZATIONS } from '../visualizations';

const two = (n: number) => String(n).padStart(2, '0');

export function Interface() {
  const index = useStore((s) => s.stage);
  const run = useStore((s) => s.run);
  const cue = useStore((s) => s.cue);
  const presenter = useStore((s) => s.presenter);
  const full = useFullscreen();
  const stage = STAGES[index];
  const { Side, Main } = VISUALIZATIONS[stage.visualization];

  return (
    <div className="interface">
      <AnimatePresence mode="wait">
        <motion.main
          key={`${index}-${run}`}
          aria-label={`Stage ${two(index)}: ${stage.name}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.18 } }}
          transition={{ duration: 0.5 }}
        >
          {stage.layout === 'side' && (
            <section className="side">
              <h1 className="headline">{stage.title}</h1>
              {stage.explanation && <p className="lede">{stage.explanation}</p>}
              {Side && <Side cue={cue} />}
            </section>
          )}
          {Main && (stage.layout === 'side' ? <div className="viz"><Main cue={cue} /></div> : <Main cue={cue} />)}
        </motion.main>
      </AnimatePresence>

      <header className="topbar">
        <div className="wordmark">AuthentiMed</div>
        {!presenter && (
          <div className="tools">
            <Tool label="Restart demonstration (Home)" onClick={restart}><SkipBack /></Tool>
            <Tool label="Replay this animation (R)" onClick={replay}><RotateCcw /></Tool>
            <Tool label="Presenter mode: hide controls (P)" onClick={() => setState({ presenter: true })}><MonitorPlay /></Tool>
            <Tool label={full ? 'Exit fullscreen (F)' : 'Fullscreen (F)'} onClick={toggleFullscreen}>{full ? <Shrink /> : <Expand />}</Tool>
          </div>
        )}
      </header>

      {presenter ? (
        <div className="hairline" style={{ width: `${((index + 1) / STAGES.length) * 100}%` }} />
      ) : (
        <footer className="bottombar">
          <div className="stage-name" aria-live="polite"><b>{two(index)}</b><span>{stage.name}</span></div>
          <nav className="rail" aria-label="Stages">
            {STAGES.map((s) => (
              <button
                key={s.id}
                type="button"
                title={s.name}
                aria-label={`Stage ${two(s.id)}: ${s.name}`}
                aria-current={s.id === index ? 'step' : undefined}
                className={s.id === index ? 'now' : s.id < index ? 'done' : ''}
                onClick={() => goTo(s.id)}
              >
                {two(s.id)}
              </button>
            ))}
          </nav>
          <div className="move">
            <button type="button" className="back" aria-label="Previous stage" title="Previous (left arrow)" disabled={index === 0} onClick={previous}><ChevronLeft /></button>
            <button type="button" className="forward" title="Next (right arrow or space)" disabled={!stage.navigation.next} onClick={next}>Next<ChevronRight /></button>
          </div>
        </footer>
      )}
    </div>
  );
}

const Tool = ({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" className="tool" aria-label={label} title={label} onClick={onClick}>{children}</button>
);
