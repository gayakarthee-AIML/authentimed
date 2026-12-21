import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { STAGES } from '../data/stages';
import { rig } from '../animations/rig';
import { getState } from '../hooks/store';
import type { PartId } from '../types';
import { ANCHORS, HINGE, LID_OPEN, PARTS } from './modelConfig';

/** Live world-space handles for annotations, wires and light. */
export const anchors = new Map<string, THREE.Object3D>();

const HIGHLIGHT = new THREE.Color('#3d7bff');
const smooth = (t: number) => t * t * (3 - 2 * t);

type Fadable = THREE.MeshStandardMaterial & { userData: { base?: { opacity: number; emissive: THREE.Color } } };

/**
 * Gives one component its behaviour: explode offset, lid hinge, highlight and fade.
 * It does not care whether its children are procedural meshes or a node from a GLB.
 */
export function Part({ id, children }: { id: PartId; children: ReactNode }) {
  const spec = PARTS[id];
  const outer = useRef<THREE.Group>(null!);
  const hinge = useRef<THREE.Group>(null!);
  const content = useRef<THREE.Group>(null!);
  const materials = useRef<Fadable[]>([]);
  const meshes = useRef<THREE.Mesh[]>([]);

  useLayoutEffect(() => {
    // Every part owns its materials, so one part can glow or fade without touching another.
    const clones = new Map<THREE.Material, Fadable>();
    const own = (m: THREE.Material) => {
      let c = clones.get(m);
      if (!c) {
        c = m.clone() as Fadable;
        c.userData = { base: { opacity: m.opacity, emissive: (m as Fadable).emissive?.clone() } };
        if (spec.fade) c.transparent = true;
        clones.set(m, c);
      }
      return c;
    };
    const found: THREE.Mesh[] = [];
    content.current.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || mesh.userData.free) return;
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material);
      found.push(mesh);
    });
    materials.current = [...clones.values()];
    meshes.current = found;

    const mine = Object.entries(ANCHORS).filter(([, a]) => a.part === id);
    const placed = mine.map(([name, a]) => {
      const fromFile = content.current.getObjectByName(`anchor_${name}`);
      const o = fromFile ?? new THREE.Object3D();
      if (!fromFile) {
        o.position.set(...a.at);
        content.current.add(o);
      }
      anchors.set(name, o);
      return { name, o, fromFile };
    });
    return () => {
      placed.forEach(({ name, o, fromFile }) => {
        if (anchors.get(name) === o) anchors.delete(name);
        if (!fromFile) o.removeFromParent();
      });
      materials.current.forEach((m) => m.dispose());
    };
  }, [id, spec]);

  useFrame(() => {
    const stage = STAGES[getState().stage];
    const listed = stage.visibleParts === 'all' || stage.visibleParts.includes(id);
    const fade = spec.fade ? Math.max(rig[spec.fade] as number, spec.fadeFloor ? Math.max(spec.fadeFloor, rig.explode) : 0) : 1;
    outer.current.visible = listed && fade > 0.004;
    if (!outer.current.visible) return;

    const e = smooth(THREE.MathUtils.clamp((rig.explode * 1.4 - spec.delay) / (1.4 - 0.4), 0, 1));
    outer.current.position.set(spec.explode[0] * e, spec.explode[1] * e, spec.explode[2] * e);
    if (id === 'tablet') {
      outer.current.position.y += rig.tabletY;
    }
    if (spec.hinged) hinge.current.rotation.x = rig.lid * LID_OPEN;

    const glow = spec.highlight ? (rig[spec.highlight] as number) : 0;
    for (const m of materials.current) {
      const base = m.userData.base!;
      if (m.emissive && base.emissive) m.emissive.copy(base.emissive).lerp(HIGHLIGHT, glow * 0.24);
      if (spec.fade) {
        m.opacity = base.opacity * fade;
        m.depthWrite = fade > 0.9;
      }
    }
    if (spec.fade) for (const m of meshes.current) m.castShadow = fade > 0.7;
  });

  return (
    <group ref={outer}>
      <group ref={hinge} position={spec.hinged ? HINGE : undefined}>
        <group ref={content} position={spec.hinged ? [-HINGE[0], -HINGE[1], -HINGE[2]] : undefined}>
          {children}
        </group>
      </group>
    </group>
  );
}
