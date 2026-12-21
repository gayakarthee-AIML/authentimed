import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { rig } from '../animations/rig';
import { getState } from '../hooks/store';
import { TabletMesh } from '../models/ProceduralDevice';

/** Two near-identical tablets for stage 06, parked far above the device. */
export function Twins() {
  const root = useRef<THREE.Group>(null!);
  const pair = useRef<(THREE.Group | null)[]>([]);
  const lift = useRef([0, 0]);
  useFrame((_, dt) => {
    root.current.visible = rig.twins > 0.5;
    if (!root.current.visible) return;
    const { profile } = getState();
    pair.current.forEach((g, i) => {
      const chosen = profile === (i ? 'b' : 'a') ? 1 : 0;
      lift.current[i] += (chosen - lift.current[i]) * (1 - Math.exp(-dt * 7));
      if (!g) return;
      g.position.y = 0.55 + lift.current[i] * 0.32;
      const other = profile !== 'both' && !chosen;
      const s = g.scale.x + ((other ? 1.55 : 1.8) - g.scale.x) * (1 - Math.exp(-dt * 7));
      g.scale.setScalar(s);
    });
  });
  return (
    <group ref={root} position={[0, 30, 0]} visible={false}>
      <pointLight position={[-2.5, 5, 3]} intensity={70} />
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <cylinderGeometry args={[3.9, 3.9, 0.08, 96]} />
        <meshStandardMaterial color="#141926" metalness={0.5} roughness={0.5} />
      </mesh>
      {[-1.75, 1.75].map((x, i) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[1.42, 1.5, 0.12, 64]} />
            <meshStandardMaterial color="#1f2636" metalness={0.6} roughness={0.42} />
          </mesh>
          <group ref={(g) => (pair.current[i] = g)} position={[0, 0.55, 0]} rotation-y={i ? 0.62 : 0.5} scale={1.8}>
            <TabletMesh />
          </group>
        </group>
      ))}
    </group>
  );
}
