import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { rig } from '../animations/rig';
import { getState } from '../hooks/store';
import { anchors } from '../models/Part';
import type { Rig } from '../types';
import { STAGES } from '../data/stages';

interface WireProps {
  from: string;
  to: string;
  color: string;
  /** sideways separation inside a bundle */
  lane?: number;
  /** pulls the middle of the wire, in units */
  bow?: [number, number, number];
  /** route in the assembled device, eased back to a plain curve as it explodes */
  via?: [[number, number, number], [number, number, number]];
  radius?: number;
  /** rig value that switches the travelling packets on */
  flow?: keyof Rig;
  packetColor?: string;
  reverse?: boolean;
  packets?: number;
  /** names a point on the wire so annotations can attach to it */
  mark?: { name: string; t: number }[];
  visible?: keyof Rig;
}

const FORWARD = new THREE.Vector3(0, 0, 1);

/** A physical wire that follows its two anchors, plus the data travelling through it. */
function Wire({ from, to, color, lane = 0, bow = [0, 0, 0], via, radius = 0.035, flow, packetColor = '#8fb4ff', reverse, packets = 6, mark, visible }: WireProps) {
  const tube = useRef<THREE.Mesh>(null!);
  const beads = useRef<THREE.InstancedMesh>(null!);
  const marks = useMemo(() => (mark ?? []).map((m) => ({ ...m, o: new THREE.Object3D() })), []); // eslint-disable-line
  const tmp = useMemo(() => ({
    a: new THREE.Vector3(), b: new THREE.Vector3(), la: new THREE.Vector3(1e9, 0, 0), lb: new THREE.Vector3(),
    p: new THREE.Vector3(), t: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(),
    curve: new THREE.CatmullRomCurve3([0, 1, 2, 3].map(() => new THREE.Vector3())),
  }), []);

  useEffect(() => {
    marks.forEach((m) => anchors.set(m.name, m.o));
    return () => {
      marks.forEach((m) => anchors.delete(m.name));
      tube.current?.geometry.dispose();
    };
  }, [marks]);

  useFrame(({ clock }) => {
    const A = anchors.get(from);
    const B = anchors.get(to);
    const show = !!A && !!B && STAGES[getState().stage].visibleParts === 'all' && (!visible || (rig[visible] as number) > 0.5);
    tube.current.visible = beads.current.visible = show;
    if (!show) return;
    A!.getWorldPosition(tmp.a);
    B!.getWorldPosition(tmp.b);
    tmp.a.z += lane;
    tmp.b.z += lane;
    if (tmp.a.distanceToSquared(tmp.la) + tmp.b.distanceToSquared(tmp.lb) > 1e-5) {
      tmp.la.copy(tmp.a);
      tmp.lb.copy(tmp.b);
      const [p0, p1, p2, p3] = tmp.curve.points;
      p0.copy(tmp.a);
      p3.copy(tmp.b);
      p1.lerpVectors(tmp.a, tmp.b, 0.3).add(tmp.p.set(...bow));
      p2.lerpVectors(tmp.a, tmp.b, 0.72).add(tmp.p.set(...bow).multiplyScalar(0.6));
      if (via) {
        p1.lerp(tmp.p.set(...via[0]), 1 - rig.explode);
        p2.lerp(tmp.p.set(...via[1]), 1 - rig.explode);
      }
      tmp.curve.updateArcLengths();
      tube.current.geometry.dispose();
      tube.current.geometry = new THREE.TubeGeometry(tmp.curve, 36, radius, 7);
      marks.forEach((m) => tmp.curve.getPointAt(m.t, m.o.position) && m.o.updateMatrixWorld());
    }
    const strength = flow ? (rig[flow] as number) : 0;
    const gate = flow === 'signal' && !getState().ledOn ? 0 : strength;
    for (let i = 0; i < packets; i++) {
      let t = (clock.elapsedTime * 0.38 + i / packets) % 1;
      const edge = Math.min(1, Math.min(t, 1 - t) * 10);
      if (reverse) t = 1 - t;
      tmp.curve.getPointAt(t, tmp.p);
      tmp.q.setFromUnitVectors(FORWARD, tmp.curve.getTangentAt(t, tmp.t));
      tmp.s.setScalar(Math.max(1e-4, gate * edge));
      beads.current.setMatrixAt(i, tmp.m.compose(tmp.p, tmp.q, tmp.s));
    }
    beads.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <mesh ref={tube}>
        <bufferGeometry />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <instancedMesh ref={beads} args={[undefined, undefined, packets]} frustumCulled={false}>
        <boxGeometry args={[radius * 1.2 + 0.075, radius * 1.2 + 0.075, radius * 2 + 0.2]} />
        <meshBasicMaterial color={packetColor} toneMapped={false} />
      </instancedMesh>
    </>
  );
}

export function Wiring() {
  return (
    <>
      <Wire from="sensorPins" to="espI2c" color="#3569d8" lane={0.12} bow={[0.8, 0.3, 0]} flow="i2c"
        mark={[{ name: 'sda', t: 0.4 }, { name: 'i2cMid', t: 0.56 }]} />
      {/* The ESP32 drives the clock, so these pulses run the other way. */}
      <Wire from="sensorPins" to="espI2c" color="#7a5bd6" lane={-0.12} bow={[0.8, 0.3, 0]} flow="i2c" packetColor="#b9a2ff" reverse packets={12}
        mark={[{ name: 'scl', t: 0.87 }]} />
      <Wire from="sensorPins" to="espI2c" color="#a33b3b" lane={0.36} bow={[0.8, 0.3, 0]} packets={1} />
      <Wire from="sensorPins" to="espI2c" color="#2a2e38" lane={-0.36} bow={[0.8, 0.3, 0]} packets={1} />
      <Wire from="espGpio" to="driverIn" color="#3569d8" bow={[0.7, 0.1, 0.2]} flow="signal" packets={5} />
      <Wire from="driverOut" to="ledRTail" color="#8d95a6" bow={[-0.1, 0.35, 0]} flow="signal" packets={3} packetColor="#ffffff" />
      <Wire from="driverOut" to="ledLTail" color="#8d95a6" bow={[0, 0.75, -3]} via={[[1, 4.7, -3.15], [-4.3, 4.75, -3.1]]} flow="signal" packets={7} packetColor="#ffffff" />
      <Wire from="usb" to="laptopPort" color="#20242e" radius={0.11} bow={[0.3, -2.2, 1.6]} flow="usbData" visible="laptop" packets={9} />
    </>
  );
}
