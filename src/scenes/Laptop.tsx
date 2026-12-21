import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { rig } from '../animations/rig';
import { STREAM } from '../data/simulated';
import { CHANNELS } from '../data/channels';
import { anchors } from '../models/Part';

/** Plain, unbranded computer that receives the readings. */
export function Laptop() {
  const root = useRef<THREE.Group>(null!);
  const port = useRef<THREE.Object3D>(null!);
  const screen = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 480;
    return { c, x: c.getContext('2d')!, t: Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace }) };
  }, []);
  const drawn = useRef(-1);

  useEffect(() => {
    anchors.set('laptopPort', port.current);
    return () => {
      anchors.delete('laptopPort');
      screen.t.dispose();
    };
  }, [screen]);

  useFrame(() => {
    root.current.visible = rig.laptop > 0.01;
    if (!root.current.visible) return;
    const s = 0.9 + rig.laptop * 0.1;
    root.current.scale.setScalar(s);
    root.current.position.y = (1 - rig.laptop) * -0.5;
    // Bars rise as packets arrive. Redrawn only when the picture changes.
    const level = Math.round(rig.usbData * 40) / 40;
    if (level === drawn.current) return;
    drawn.current = level;
    const { x, t } = screen;
    x.fillStyle = '#070b16';
    x.fillRect(0, 0, 768, 480);
    x.fillStyle = '#dfe7fa';
    x.font = "500 30px 'Instrument Sans Variable', sans-serif";
    x.fillText('Incoming scan', 44, 66);
    x.fillStyle = '#7f8cab';
    x.font = "400 21px 'Instrument Sans Variable', sans-serif";
    x.fillText('Simulated demonstration data', 44, 98);
    const max = Math.max(...STREAM.map((s) => s.counts));
    STREAM.forEach((s, i) => {
      const k = THREE.MathUtils.clamp(level * 1.6 - (i / 12) * 0.6, 0, 1);
      const h = Math.max(3, (s.counts / max) * 270 * k);
      x.fillStyle = CHANNELS[i].color;
      x.fillRect(48 + i * 57, 430 - h, 36, h);
    });
    t.needsUpdate = true;
  });

  return (
    <group ref={root} visible={false} position={[14.2, 0, 0.4]} rotation-y={-0.12}>
      <RoundedBox args={[8, 0.28, 5.4]} radius={0.12} position={[0, 0.2, 0.6]} castShadow receiveShadow>
        <meshStandardMaterial color="#3a404c" metalness={0.7} roughness={0.42} />
      </RoundedBox>
      <mesh position={[0, 0.345, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[7, 2.3]} />
        <meshStandardMaterial color="#12151c" roughness={0.8} />
      </mesh>
      <group position={[0, 0.34, -2.05]} rotation-x={-0.2}>
        <RoundedBox args={[8, 5.1, 0.16]} radius={0.08} position={[0, 2.55, 0]} castShadow>
          <meshStandardMaterial color="#2b303a" metalness={0.7} roughness={0.42} />
        </RoundedBox>
        <mesh position={[0, 2.58, 0.09]}>
          <planeGeometry args={[7.55, 4.66]} />
          <meshBasicMaterial map={screen.t} toneMapped={false} />
        </mesh>
      </group>
      <object3D ref={port} position={[-4.05, 0.2, 0.2]} />
    </group>
  );
}
