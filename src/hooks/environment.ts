import { useEffect, useState } from 'react';
import { cycleChoice, getState, goTo, next, previous, replay, restart, setState } from './store';

export function useReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, set] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query);
    const on = () => set(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return reduced;
}

export function useFullscreen() {
  const [active, set] = useState(false);
  useEffect(() => {
    const on = () => set(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  return active;
}

export const toggleFullscreen = () => {
  const done = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.();
  // A host page may forbid fullscreen; the demonstration carries on without it.
  done?.catch(() => {});
};

export function hasWebGL() {
  if (new URLSearchParams(location.search).has('nowebgl')) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

export function useKeyboard() {
  useEffect(() => {
    // After a mouse click the button keeps focus. Space should still advance the slide then,
    // and only press the button when the presenter reached it with Tab.
    let tabbed = false;
    const pointer = () => (tabbed = false);
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Tab') tabbed = true;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const focused = document.activeElement as HTMLElement | null;
      const onControl = tabbed && focused?.matches('button');
      if ((e.key === ' ' || e.key === 'Enter') && onControl) return;

      const actions: Record<string, () => void> = {
        ArrowRight: next,
        PageDown: next,
        ' ': next,
        ArrowLeft: previous,
        PageUp: previous,
        ArrowUp: () => cycleChoice(-1),
        ArrowDown: () => cycleChoice(1),
        Home: restart,
        End: () => goTo(9),
        r: replay,
        f: toggleFullscreen,
        p: () => setState({ presenter: !getState().presenter }),
      };
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const run = /^\d$/.test(key) ? () => goTo(Number(key)) : actions[key];
      if (!run) return;
      e.preventDefault();
      // Holding a key down must not race through the presentation.
      if (e.repeat) return;
      focused?.blur();
      run();
    };
    addEventListener('keydown', on);
    addEventListener('pointerdown', pointer);
    return () => {
      removeEventListener('keydown', on);
      removeEventListener('pointerdown', pointer);
    };
  }, []);
}
