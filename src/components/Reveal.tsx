import { motion, type MotionStyle } from 'framer-motion';
import type { ReactNode } from 'react';

/** Content that waits for its cue. It keeps its space, so nothing on screen jumps. */
export const Reveal = ({ show, children, className, style }: { show: boolean; children?: ReactNode; className?: string; style?: MotionStyle }) => (
  <motion.div
    className={className}
    style={{ ...style, visibility: show ? 'visible' : 'hidden' }}
    initial={false}
    animate={{ opacity: show ? 1 : 0 }}
    transition={{ duration: show ? 0.6 : 0 }}
  >
    {children}
  </motion.div>
);
