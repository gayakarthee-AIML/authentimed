import { MotionConfig } from 'framer-motion';
import { Component, useEffect, useState, type ReactNode } from 'react';
import { playStage, stopStage } from './animations/director';
import { FallbackDevice } from './components/FallbackDevice';
import { Interface } from './components/Interface';
import { hasWebGL, useKeyboard, useReducedMotion } from './hooks/environment';
import { setState, useStore } from './hooks/store';
import { AnnotationLayer } from './scenes/Annotations';
import { Scene } from './scenes/Scene';
import { Behind } from './visualizations/Hero';

export function App() {
  const [webgl, setWebgl] = useState(hasWebGL);
  const ready = useStore((s) => s.ready);
  const run = useStore((s) => s.run);
  const reduced = useReducedMotion();
  useKeyboard();

  useEffect(() => {
    if (!webgl) setState({ ready: true });
  }, [webgl]);

  const stage = useStore((s) => s.stage);
  useEffect(() => {
    if (!ready) return;
    playStage(stage, reduced, (cue) => setState({ cue }));
    return stopStage;
  }, [ready, stage, run, reduced]);

  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
      <div className="app">
        <Behind />
        {webgl ? (
          <SceneBoundary onFail={() => setWebgl(false)}>
            <Scene onLost={() => setWebgl(false)} />
            <AnnotationLayer />
          </SceneBoundary>
        ) : (
          <FallbackDevice />
        )}
        {ready && <Interface />}
      </div>
    </MotionConfig>
  );
}

/** A graphics failure must never take the presentation down with it. */
class SceneBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch(e: Error) {
    console.error('[AuthentiMed] 3D scene failed; using the flat drawing.', e);
    this.props.onFail();
  }
  render = () => (this.state.failed ? null : this.props.children);
}
