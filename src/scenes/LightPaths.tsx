import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { rig } from '../animations/rig';
import { seeded } from '../data/random';
import { STAGES } from '../data/stages';
import { getState } from '../hooks/store';
import { CX } from '../models/modelConfig';

/**
 * Illustrative light. It stays white all the way to the sensor, because in the real
 * device nothing separates wavelengths before the filters on the chip.
 */
const TABLET = new THREE.Vector3(CX, 1.9, 0);
const CHIP = new THREE.Vector3(CX, 4.88, 0);
const TIPS = [-1, 1].map((s) => new THREE.Vector3(CX + s * 2.0, 3.55, 0));

interface Ray { a: THREE.Vector3; b: THREE.Vector3; kind: 'in' | 'out' | 'lost' }

const RAYS: Ray[] = (() => {
  const rnd = seeded(5);
  const spot = () => {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 0.5;
    return new THREE.Vector3(TABLET.x + Math.cos(a) * r, TABLET.y, Math.sin(a) * r);
  };
  const rays: Ray[] = [];
  for (const tip of TIPS) for (let i = 0; i < 6; i++) rays.push({ a: tip, b: spot(), kind: 'in' });
  for (let i = 0; i < 7; i++) {
    const t = CHIP.clone();
    t.x += (rnd() - 0.5) * 0.4;
    t.z += (rnd() - 0.5) * 0.26;
    rays.push({ a: spot(), b: t, kind: 'out' });
  }
  // Diffuse reflection also goes everywhere else and is absorbed by the black walls.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + rnd() * 0.3;
    const tilt = 0.55 + rnd() * 0.55;
    const d = new THREE.Vector3(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt));
    rays.push({ a: spot(), b: TABLET.clone().addScaledVector(d, 2.1), kind: 'lost' });
  }
  return rays;
})();
const PER_RAY = 4;

export function LightPaths() {
  const dashes = useRef<THREE.InstancedMesh>(null!);
  const spots = useRef<(THREE.SpotLight | null)[]>([]);
  const fill = useRef<THREE.PointLight>(null!);
  const root = useRef<THREE.Group>(null!);
  const level = useRef(0);
  const beam = useMemo(() => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { k: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying float f;
      void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position,1.); vec3 n = normalize(normalMatrix*normal);
      f = abs(dot(n, normalize(-p.xyz))); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform float k; varying vec2 vUv; varying float f;
      void main(){ float a = k * pow(f, 1.6) * mix(.10, .42, pow(vUv.y, 1.5)); gl_FragColor = vec4(vec3(.93,.96,1.)*a, a); }`,
  }), []);
  const back = useMemo(() => beam.clone(), [beam]);

  const cones = useMemo(() => {
    const build = (from: THREE.Vector3, to: THREE.Vector3, r0: number, r1: number) => {
      const g = new THREE.CylinderGeometry(r0, r1, from.distanceTo(to), 40, 1, true);
      const m = new THREE.Matrix4().compose(
        from.clone().lerp(to, 0.5),
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), from.clone().sub(to).normalize()),
        new THREE.Vector3(1, 1, 1),
      );
      return g.applyMatrix4(m);
    };
    return { in: TIPS.map((t) => build(t, TABLET, 0.18, 0.72)), out: build(CHIP, TABLET, 0.24, 0.6) };
  }, []);

  useLayoutEffect(() => {
    const white = new THREE.Color('#ffffff');
    const dim = new THREE.Color('#39486b');
    RAYS.forEach((r, i) => {
      for (let j = 0; j < PER_RAY; j++) dashes.current.setColorAt(i * PER_RAY + j, r.kind === 'lost' ? dim : white);
    });
    spots.current.forEach((s) => {
      if (!s) return;
      s.target.position.copy(TABLET);
      s.target.updateMatrixWorld();
    });
    return () => {
      beam.dispose();
      back.dispose();
    };
  }, [beam, back]);

  const t = useMemo(() => ({ p: new THREE.Vector3(), d: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), m: new THREE.Matrix4(), up: new THREE.Vector3(0, 1, 0) }), []);

  useFrame(({ clock }, dt) => {
    // The toggle eases rather than snapping, like a real supply settling.
    level.current += ((getState().ledOn ? 1 : 0) - level.current) * (1 - Math.exp(-dt * 9));
    const on = level.current;
    const here = STAGES[getState().stage].visibleParts === 'all';
    spots.current.forEach((s) => s && (s.intensity = here ? rig.led * on * 30 : 0));
    fill.current.intensity = here ? rig.led * on * 6 : 0;
    root.current.visible = here && on * Math.max(rig.rayIn, rig.rayOut) > 0.01;
    if (!root.current.visible) return;
    beam.uniforms.k.value = rig.rayIn * on;
    back.uniforms.k.value = rig.rayOut * on * 0.6;

    RAYS.forEach((r, i) => {
      const k = (r.kind === 'in' ? rig.rayIn : rig.rayOut) * on;
      t.d.subVectors(r.b, r.a);
      const len = t.d.length();
      t.q.setFromUnitVectors(t.up, t.d.divideScalar(len));
      for (let j = 0; j < PER_RAY; j++) {
        const u = (clock.elapsedTime * 0.55 + j / PER_RAY + i * 0.137) % 1;
        const fade = Math.min(1, u * 6) * Math.min(1, (1 - u) * (r.kind === 'lost' ? 1.6 : 6));
        t.p.copy(r.a).addScaledVector(t.d, u * len);
        t.s.set(fade * k, fade * k * 0.26, fade * k).max(t.up.clone().multiplyScalar(0).addScalar(1e-4));
        dashes.current.setMatrixAt(i * PER_RAY + j, t.m.compose(t.p, t.q, t.s));
      }
    });
    dashes.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      {TIPS.map((p, i) => (
        <spotLight key={i} ref={(s) => (spots.current[i] = s)} position={p} angle={0.5} penumbra={0.7} intensity={0} distance={9} color="#f4f7ff" />
      ))}
      <pointLight ref={fill} position={[CX, 2.8, 0.6]} intensity={0} distance={7} color="#eaf0ff" />
      <group ref={root} visible={false}>
        {cones.in.map((g, i) => <mesh key={i} geometry={g} material={beam} />)}
        <mesh geometry={cones.out} material={back} />
        <instancedMesh ref={dashes} args={[undefined, undefined, RAYS.length * PER_RAY]} frustumCulled={false}>
          <cylinderGeometry args={[0.016, 0.016, 1, 6]} />
          <meshBasicMaterial transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </instancedMesh>
      </group>
    </>
  );
}
