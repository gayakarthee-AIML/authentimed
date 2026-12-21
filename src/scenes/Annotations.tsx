import { useFrame, useThree } from '@react-three/fiber';
import { AnimatePresence, motion } from 'framer-motion';
import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import * as THREE from 'three';
import { STAGES } from '../data/stages';
import { useStore } from '../hooks/store';
import { anchors } from '../models/Part';
import type { Annotation } from '../types';

interface Live { a: Annotation; label: HTMLElement; line: SVGLineElement | null; dot: SVGCircleElement | null }
const live = new Set<Live>();

/** Runs inside the canvas and pins the leader lines to moving parts. */
export function AnnotationProjector() {
  const { camera, size } = useThree();
  const v = useRef(new THREE.Vector3());
  useFrame(() => {
    for (const { a, label, line, dot } of live) {
      const o = anchors.get(a.anchor);
      // A CAD file may lack a part; its label then has nothing to point at.
      label.parentElement!.style.display = o ? '' : 'none';
      if (!o) continue;
      o.getWorldPosition(v.current).project(camera);
      const x = ((v.current.x + 1) / 2) * size.width;
      const y = ((1 - v.current.y) / 2) * size.height;
      if (a.tag) {
        label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
        continue;
      }
      const left = a.x * size.width;
      const w = label.offsetWidth;
      const fromRight = x > left + w / 2;
      const x1 = fromRight ? left + w + 10 : left - 10;
      const y1 = label.offsetTop + label.offsetHeight * (a.detail ? 0.27 : 0.5);
      line?.setAttribute('x1', `${x1}`);
      line?.setAttribute('y1', `${y1}`);
      line?.setAttribute('x2', `${x}`);
      line?.setAttribute('y2', `${y}`);
      dot?.setAttribute('cx', `${x}`);
      dot?.setAttribute('cy', `${y}`);
      label.dataset.side = fromRight ? 'right' : 'left';
    }
  }, 2);
  return null;
}

export function AnnotationLayer() {
  const stage = useStore((s) => s.stage);
  const run = useStore((s) => s.run);
  const cue = useStore((s) => s.cue);
  return (
    <div className="annotation-layer">
      <AnimatePresence>
        {STAGES[stage].annotations
          .filter((a) => cue >= a.cue)
          .map((a) => (
            <Label key={`${run}-${a.anchor}`} a={a} />
          ))}
      </AnimatePresence>
    </div>
  );
}

function Label({ a }: { a: Annotation }) {
  const label = useRef<HTMLDivElement>(null!);
  const line = useRef<SVGLineElement>(null);
  const dot = useRef<SVGCircleElement>(null);
  useLayoutEffect(() => {
    const entry = { a, label: label.current, line: line.current, dot: dot.current };
    live.add(entry);
    return () => void live.delete(entry);
  }, [a]);
  if (a.tag)
    return (
      <motion.div className="tag-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
        <div ref={label} className="tag">{a.title}</div>
      </motion.div>
    );
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.45 }}>
      <svg className="leader">
        <line ref={line} />
        <circle ref={dot} r="3.5" />
      </svg>
      <div ref={label} className="annotation" style={{ left: `${a.x * 100}%`, '--y': a.y } as CSSProperties}>
        <strong>{a.title}</strong>
        {a.detail && <span>{a.detail}</span>}
      </div>
    </motion.div>
  );
}
