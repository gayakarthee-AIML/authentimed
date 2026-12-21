import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef, type ComponentProps } from 'react';
import * as THREE from 'three';
import { rig } from '../animations/rig';
import { getState } from '../hooks/store';
import { footprint, ledGeometry, slab, tabletGeometry } from './geometry';
import { CX, type Vec3 } from './modelConfig';
import { Part } from './Part';

const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);

/** Conceptual finishes. Nothing here represents a finalized manufacturing specification. */
export const M = {
  graphite: std({ color: '#4b515d', metalness: 0.55, roughness: 0.4, envMapIntensity: 1.35 }),
  graphiteDark: std({ color: '#30353f', metalness: 0.4, roughness: 0.5 }),
  black: std({ color: '#08090c', metalness: 0, roughness: 0.96, envMapIntensity: 0.35, side: THREE.DoubleSide }),
  blackPart: std({ color: '#101218', metalness: 0.1, roughness: 0.7 }),
  steel: std({ color: '#c3c9d4', metalness: 1, roughness: 0.28 }),
  gold: std({ color: '#d9a944', metalness: 1, roughness: 0.32 }),
  pcbBlack: std({ color: '#141821', metalness: 0.15, roughness: 0.5 }),
  pcbBlue: std({ color: '#12306b', metalness: 0.15, roughness: 0.45 }),
  perf: std({ color: '#7a5a2c', metalness: 0, roughness: 0.8 }),
  chip: std({ color: '#0d0e12', metalness: 0.2, roughness: 0.4 }),
  white: std({ color: '#f4f5f7', metalness: 0, roughness: 0.55 }),
  reference: std({ color: '#ffffff', metalness: 0, roughness: 0.95 }),
  plastic: std({ color: '#dfe3ea', metalness: 0, roughness: 0.5 }),
  score: std({ color: '#a7adba', metalness: 0, roughness: 0.8 }),
  resistor: std({ color: '#c9ab7c', metalness: 0, roughness: 0.6 }),
  glass: std({ color: '#0b1020', metalness: 0.4, roughness: 0.12 }),
};

type BoxProps = { size: Vec3; at: Vec3; m: THREE.Material; r?: number } & Omit<ComponentProps<'mesh'>, 'args'>;

const Box = ({ size, at, m, r = 0, rotation }: BoxProps) =>
  r ? (
    <RoundedBox args={size} radius={r} smoothness={3} position={at} rotation={rotation} material={m} castShadow receiveShadow />
  ) : (
    <mesh position={at} rotation={rotation} material={m} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );

const Cyl = ({ r, h, at, m, r2, rotation, seg = 24 }: { r: number; r2?: number; h: number; at: Vec3; m: THREE.Material; rotation?: Vec3; seg?: number }) => (
  <mesh position={at} rotation={rotation} material={m} castShadow receiveShadow>
    <cylinderGeometry args={[r2 ?? r, r, h, seg]} />
  </mesh>
);

/** Rows of pin headers, drawn as one instanced mesh. */
function Pins({ at, size = [0.06, 0.5, 0.06], m = M.gold }: { at: Vec3[]; size?: Vec3; m?: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    const o = new THREE.Matrix4();
    at.forEach((p, i) => ref.current.setMatrixAt(i, o.makeTranslation(...p)));
    ref.current.instanceMatrix.needsUpdate = true;
  }, [at]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, at.length]} material={m}>
      <boxGeometry args={size} />
    </instancedMesh>
  );
}

/** Fine outline that appears as the enclosure turns transparent, so its form stays readable. */
function XrayEdges() {
  const mat = useRef<THREE.LineBasicMaterial>(null!);
  const edges = useMemo(() => {
    const loop = footprint(-5.5, 5.5, -4, 4, 0.9).getPoints(10);
    const p: number[] = [];
    for (const y of [0.58, 5.72])
      loop.forEach((a, i) => {
        const b = loop[(i + 1) % loop.length];
        p.push(a.x, y, a.y, b.x, y, b.y);
      });
    const k = 0.9 * (1 - Math.SQRT1_2);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.push(sx * (5.5 - k), 0.58, sz * (4 - k), sx * (5.5 - k), 5.72, sz * (4 - k));
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  }, []);
  useFrame(() => {
    mat.current.opacity = 0.5 * (1 - THREE.MathUtils.smoothstep(rig.shell, 0.1, 0.8));
    mat.current.visible = mat.current.opacity > 0.01;
  });
  return (
    <lineSegments geometry={edges}>
      <lineBasicMaterial ref={mat} color="#7f97c9" transparent depthWrite={false} />
    </lineSegments>
  );
}

function Enclosure() {
  const g = useMemo(() => {
    const outer = footprint(-5.5, 5.5, -4, 4, 0.9);
    const ring = footprint(-5.5, 5.5, -4, 4, 0.9);
    ring.holes.push(footprint(-5.2, 5.2, -3.7, 3.7, 0.62));
    return {
      base: slab(outer, 0.18, 0.55),
      foot: slab(footprint(-5.1, 5.1, -3.6, 3.6, 0.6), 0, 0.18, 0),
      walls: slab(ring, 0.58, 5.72, 0.04),
      lid: slab(footprint(-5.5, 1.62, -4, 4, { tl: 0.9, bl: 0.9, tr: 0.06, br: 0.06 }), 5.76, 6.4, 0.07),
      deck: slab(footprint(1.68, 5.5, -4, 4, { tl: 0.06, bl: 0.06, tr: 0.9, br: 0.9 }), 5.76, 6.4, 0.07),
      lidLip: slab(footprint(-4.72, 1.02, -3.2, 3.2, 0.3), 5.5, 5.78, 0),
    };
  }, []);
  const wordmark = useWordmark();
  return (
    <>
      <Part id="base">
        <mesh geometry={g.base} material={M.graphiteDark} castShadow receiveShadow />
        <mesh geometry={g.foot} material={M.blackPart} />
      </Part>
      <Part id="walls">
        <mesh geometry={g.walls} material={M.graphite} castShadow receiveShadow />
        <XrayEdges />
        {/* engraved wordmark and USB aperture on the front face */}
        <mesh position={[-3.35, 1.25, 4.012]} material={wordmark}>
          <planeGeometry args={[2.8, 0.42]} />
        </mesh>
        <Box size={[1.16, 0.56, 0.06]} at={[3.35, 1.76, 3.99]} m={M.blackPart} r={0.05} />
      </Part>
      <Part id="deck">
        <mesh geometry={g.deck} material={M.graphite} castShadow receiveShadow />
        {[...Array(9)].map((_, i) => (
          <Box key={i} size={[1.9, 0.03, 0.09]} at={[3.6, 6.39, -2.6 + i * 0.3]} m={M.blackPart} />
        ))}
      </Part>
      <Part id="lid">
        <mesh geometry={g.lid} material={M.graphite} castShadow receiveShadow />
        <mesh geometry={g.lidLip} material={M.black} />
        <Box size={[1.5, 0.07, 0.08]} at={[CX, 5.8, 3.98]} m={M.blackPart} r={0.04} />
        {[-3.9, 0.3].map((x) => (
          <Cyl key={x} r={0.17} h={1.1} at={[x, 5.72, -3.92]} m={M.steel} rotation={[0, 0, Math.PI / 2]} />
        ))}
      </Part>
    </>
  );
}

/** The product name as an alpha texture, drawn once from the bundled font. */
function useWordmark() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 77;
    const x = c.getContext('2d')!;
    x.fillStyle = '#fff';
    x.font = "600 58px 'Instrument Sans Variable', sans-serif";
    x.textBaseline = 'middle';
    x.fillText('AuthentiMed', 4, 42);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return std({ color: '#c9d0dc', metalness: 0.6, roughness: 0.4, map: t, transparent: true, alphaTest: 0.16 });
  }, []);
}

function Chamber() {
  return (
    <>
      <Part id="chamber">
        <Box size={[6.2, 0.12, 6.8]} at={[CX, 0.66, 0]} m={M.black} />
        <Box size={[6.2, 4.8, 0.12]} at={[CX, 3.1, -3.4]} m={M.black} />
        <Box size={[0.12, 4.8, 6.8]} at={[CX - 3.1, 3.1, 0]} m={M.black} />
        <Box size={[0.12, 4.8, 6.8]} at={[CX + 3.1, 3.1, 0]} m={M.black} />
      </Part>
      <Part id="chamberFront">
        <Box size={[6.2, 4.8, 0.12]} at={[CX, 3.1, 3.4]} m={M.black} />
      </Part>
      <Part id="mounts">
        {[[2.35, -2.45], [4.45, -2.45], [2.35, 2.75], [4.45, 2.75]].map(([x, z]) => (
          <Cyl key={`${x}${z}`} r={0.14} h={0.86} at={[x, 1.03, z]} m={M.graphiteDark} seg={6} />
        ))}
        {[[2.2, -1.35], [4.75, -1.35]].map(([x, z]) => (
          <Cyl key={`d${x}`} r={0.11} h={3} at={[x, 2.12, z]} m={M.graphiteDark} seg={6} />
        ))}
        {/* LED brackets on the chamber walls */}
        <Box size={[0.5, 1.1, 1.1]} at={[CX - 2.85, 4.2, 0]} m={M.blackPart} r={0.06} />
        <Box size={[0.5, 1.1, 1.1]} at={[CX + 2.85, 4.2, 0]} m={M.blackPart} r={0.06} />
      </Part>
      <Part id="holder">
        <Cyl r={1.35} r2={1.15} h={0.55} at={[CX, 0.99, 0]} m={M.blackPart} seg={48} />
        <Cyl r={0.98} h={0.18} at={[CX, 1.32, 0]} m={M.blackPart} seg={48} />
        <mesh position={[CX, 1.42, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.graphiteDark} castShadow>
          <torusGeometry args={[0.8, 0.09, 12, 56]} />
        </mesh>
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
          return <Box key={i} size={[0.24, 0.26, 0.16]} at={[CX + Math.cos(a) * 0.79, 1.48, Math.sin(a) * 0.79]} m={M.graphiteDark} rotation={[0, -a, 0]} r={0.03} />;
        })}
      </Part>
    </>
  );
}

export function TabletMesh() {
  const g = useMemo(() => tabletGeometry(), []);
  const score = useMemo(() => {
    // A narrow strip bent over the dome.
    const p = new THREE.PlaneGeometry(1.16, 0.034, 24, 1).rotateX(-Math.PI / 2);
    const v = p.attributes.position;
    for (let i = 0; i < v.count; i++) v.setY(i, 0.1335 + 0.12 * (1 - (v.getX(i) / 0.65) ** 2));
    p.computeVertexNormals();
    return p;
  }, []);
  return (
    <>
      <mesh geometry={g} material={M.white} castShadow receiveShadow />
      {/* score line */}
      <mesh geometry={score} material={M.score} />
    </>
  );
}

function SensorModule() {
  return (
    <Part id="sensor">
      <group position={[CX, 5.12, 0]}>
        <Box size={[2, 0.13, 2]} at={[0, 0, 0]} m={M.pcbBlue} r={0.05} />
        {[[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].map(([x, z]) => (
          <group key={`${x}${z}`}>
            <Cyl r={0.12} h={0.36} at={[x, 0.24, z]} m={M.steel} seg={6} />
            <Cyl r={0.15} h={0.05} at={[x, -0.09, z]} m={M.steel} />
          </group>
        ))}
        {/* sensor package, drawn larger than its real 3.1 x 2 mm so it reads on a projector */}
        <Box size={[0.62, 0.14, 0.44]} at={[0, -0.13, 0]} m={M.chip} r={0.02} />
        <Box size={[0.46, 0.02, 0.3]} at={[0, -0.205, 0]} m={M.glass} />
        <Mosaic />
        <Box size={[0.3, 0.12, 0.2]} at={[-0.62, -0.11, 0.35]} m={M.chip} />
        {[[-0.55, -0.35], [-0.35, -0.55], [0.4, -0.55], [0.5, 0.5], [-0.1, 0.55], [0.15, 0.55]].map(([x, z]) => (
          <Box key={`${x},${z}`} size={[0.12, 0.07, 0.07]} at={[x, -0.09, z]} m={M.resistor} />
        ))}
        <Box size={[0.32, 0.26, 1.1]} at={[0.86, -0.12, 0]} m={M.plastic} r={0.03} />
        <Pins at={[-0.36, -0.12, 0.12, 0.36].map((z) => [0.86, -0.26, z] as Vec3)} size={[0.14, 0.05, 0.05]} />
      </group>
    </Part>
  );
}

/**
 * Conceptual view of the filter mosaic over the photodiodes. The colours identify
 * filters, they do not depict light splitting in the chamber.
 */
function Mosaic() {
  const ref = useRef<THREE.Group>(null!);
  const tiles = useMemo(() => {
    const order = [0, 8, 4, 10, 6, 2, 3, 11, 7, 1, 9, 5];
    const colors = ['#8b4dff', '#6b52ff', '#3f6bff', '#1fa2ff', '#2fd68a', '#8fdc3c', '#b9dc32', '#ffb02e', '#ff6a3d', '#f03a3a', '#b32636', '#7d8699'];
    return order.map((c, i) => ({ color: colors[c], x: ((i % 4) - 1.5) * 0.108, z: (Math.floor(i / 4) - 1) * 0.092 }));
  }, []);
  useFrame(() => {
    ref.current.visible = rig.mosaic > 0.01;
    ref.current.position.y = -0.222 - rig.mosaic * 0.05;
    ref.current.children.forEach((c, i) => {
      const t = THREE.MathUtils.clamp(rig.mosaic * 1.8 - (i / 12) * 0.8, 0, 1);
      c.scale.setScalar(Math.max(t, 0.001));
    });
  });
  return (
    <group ref={ref}>
      {tiles.map((t) => (
        <mesh key={t.color} position={[t.x, 0, t.z]} userData={{ free: true }}>
          <boxGeometry args={[0.094, 0.02, 0.079]} />
          <meshStandardMaterial color={t.color} emissive={t.color} emissiveIntensity={0.55} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

function Led({ side }: { side: -1 | 1 }) {
  const g = useMemo(() => ledGeometry(), []);
  const mat = useRef<THREE.MeshStandardMaterial>(null!);
  useFrame(() => {
    const on = rig.led * (getState().ledOn ? 1 : 0);
    mat.current.emissiveIntensity += (on * 3.2 - mat.current.emissiveIntensity) * 0.25;
  });
  // Points from the chamber wall down to the tablet.
  const from = new THREE.Vector3(CX + side * 2.55, 4.05, 0);
  const aim = new THREE.Vector3(CX, 1.7, 0).sub(from).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim);
  return (
    <Part id={side < 0 ? 'ledL' : 'ledR'}>
      <group position={from} quaternion={q}>
        <mesh geometry={g} userData={{ free: true }}>
          <meshStandardMaterial ref={mat} color="#8e99b0" emissive="#ffffff" emissiveIntensity={0} roughness={0.12} transparent opacity={0.78} />
        </mesh>
        <Cyl r={0.36} h={0.12} at={[0, -0.02, 0]} m={M.graphiteDark} />
        {[-0.09, 0.09].map((x) => (
          <Box key={x} size={[0.04, 0.55, 0.04]} at={[x, -0.3, 0]} m={M.steel} />
        ))}
      </group>
    </Part>
  );
}

function DriverBoard() {
  const holes = useMemo(() => {
    const p: Vec3[] = [];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) p.push([-1.12 + i * 0.28, 0.066, -0.84 + j * 0.28]);
    return p;
  }, []);
  const at: Vec3 = [3.45, 3.68, -0.55];
  return (
    <>
      <Part id="driver">
        <group position={at}>
          <Box size={[2.6, 0.12, 2.1]} at={[0, 0, 0]} m={M.perf} />
          <Pins at={holes} size={[0.12, 0.012, 0.12]} />
        </group>
      </Part>
      <Part id="transistor">
        <group position={[2.95, 3.76, -0.55]}>
          {[-0.14, 0, 0.14].map((x) => (
            <Box key={x} size={[0.045, 0.32, 0.045]} at={[x, 0.14, 0]} m={M.steel} />
          ))}
          {/* TO-92 body, flat side to the front */}
          <mesh position={[0, 0.53, 0]} material={M.chip} castShadow>
            <cylinderGeometry args={[0.25, 0.25, 0.48, 28, 1, false, Math.PI / 2 + 0.5, Math.PI * 2 - 1.0 - Math.PI * 0.32]} />
          </mesh>
          <Box size={[0.42, 0.48, 0.2]} at={[0, 0.53, 0.05]} m={M.chip} r={0.03} />
        </group>
      </Part>
      <Part id="resistors">
        {[-0.95, -0.2].map((z) => (
          <group key={z} position={[4.0, 3.98, z]}>
            <Cyl r={0.12} h={0.52} at={[0, 0, 0]} m={M.resistor} rotation={[0, 0, Math.PI / 2]} />
            {(['#c0392b', '#c0392b', '#7a4a24', '#d4a017'] as const).map((c, i) => (
              <mesh key={i} position={[-0.17 + i * 0.1 + (i === 3 ? 0.05 : 0), 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.124, 0.124, 0.045, 20]} />
                <meshStandardMaterial color={c} roughness={0.6} />
              </mesh>
            ))}
            <Box size={[1.0, 0.04, 0.04]} at={[0, 0, 0]} m={M.steel} />
            {[-0.5, 0.5].map((x) => <Box key={x} size={[0.04, 0.26, 0.04]} at={[x, -0.12, 0]} m={M.steel} />)}
          </group>
        ))}
      </Part>
    </>
  );
}

function Esp32() {
  const pins = useMemo(() => {
    const p: Vec3[] = [];
    for (let i = 0; i < 15; i++) for (const x of [-1.17, 1.17]) p.push([x, -0.12, -2.1 + i * 0.27]);
    return p;
  }, []);
  const at: Vec3 = [3.4, 1.55, 0.6];
  return (
    <>
      <Part id="esp32">
        <group position={at}>
          <Box size={[2.6, 0.14, 5.4]} at={[0, 0, 0]} m={M.pcbBlack} r={0.05} />
          <Box size={[0.26, 0.22, 4.2]} at={[-1.17, -0.17, -0.2]} m={M.chip} />
          <Box size={[0.26, 0.22, 4.2]} at={[1.17, -0.17, -0.2]} m={M.chip} />
          <Pins at={pins} size={[0.07, 0.5, 0.07]} />
          {/* radio module: carrier, shield, antenna trace */}
          <Box size={[1.8, 0.08, 2.5]} at={[0, 0.11, -1.62]} m={M.pcbBlack} />
          <Box size={[1.58, 0.24, 1.76]} at={[0, 0.25, -1.3]} m={M.steel} r={0.04} />
          {[...Array(5)].map((_, i) => (
            <Box key={i} size={[0.05, 0.015, 0.45]} at={[-0.6 + i * 0.3, 0.158, -2.55]} m={M.gold} />
          ))}
          {[...Array(4)].map((_, i) => (
            <Box key={`b${i}`} size={[0.3, 0.015, 0.05]} at={[-0.45 + i * 0.3, 0.158, i % 2 ? -2.33 : -2.77]} m={M.gold} />
          ))}
          {/* CP2102 bridge, regulator, buttons */}
          <Box size={[0.5, 0.1, 0.5]} at={[0.15, 0.12, 1.15]} m={M.chip} />
          <Box size={[0.38, 0.14, 0.62]} at={[-0.55, 0.13, 0.85]} m={M.chip} />
          {[-0.72, 0.72].map((x) => (
            <group key={x}>
              <Box size={[0.36, 0.14, 0.36]} at={[x, 0.13, 2.25]} m={M.steel} />
              <Cyl r={0.1} h={0.08} at={[x, 0.23, 2.25]} m={M.chip} />
            </group>
          ))}
          {[[0.7, 0.3], [0.7, 0.6], [0.7, 0.9], [-0.2, 0.2], [0.2, 0.2], [0.65, 1.5], [-0.3, 1.6]].map(([x, z]) => (
            <Box key={`${x},${z}`} size={[0.16, 0.07, 0.09]} at={[x, 0.1, z]} m={M.resistor} />
          ))}
        </group>
      </Part>
      <Part id="usb">
        <group position={[3.35, 1.76, 3.6]}>
          <UsbShell />
        </group>
      </Part>
    </>
  );
}

function UsbShell() {
  const g = useMemo(() => {
    const pill = (w: number, h: number) => {
      const s = new THREE.Shape();
      const r = h / 2;
      s.moveTo(-w / 2 + r, -r);
      s.lineTo(w / 2 - r, -r);
      s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
      s.lineTo(-w / 2 + r, r);
      s.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false);
      return s;
    };
    const s = pill(0.92, 0.34);
    s.holes.push(pill(0.82, 0.24));
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.75, bevelEnabled: false, curveSegments: 10 });
    e.translate(0, 0, -0.25);
    return e;
  }, []);
  return (
    <>
      <mesh geometry={g} material={M.steel} castShadow />
      <Box size={[0.6, 0.07, 0.5]} at={[0, 0, 0.1]} m={M.chip} />
      <Box size={[0.7, 0.22, 0.05]} at={[0, 0, -0.2]} m={M.chip} />
    </>
  );
}

/** Removable white tile. It is swapped into the holder to take the white reference reading. */
const Reference = () => (
  <Part id="reference">
    <Box size={[2, 0.16, 1.7]} at={[3.4, 0.72, 2.2]} m={M.graphiteDark} r={0.05} />
    <Cyl r={0.65} h={0.12} at={[3.4, 0.84, 2.2]} m={M.reference} seg={48} />
  </Part>
);

export function ProceduralDevice() {
  return (
    <>
      <Enclosure />
      <Chamber />
      <Part id="tablet">
        <group position={[CX, 1.66, 0]} rotation={[0, 0.5, 0]}>
          <TabletMesh />
        </group>
      </Part>
      <SensorModule />
      <Led side={-1} />
      <Led side={1} />
      <DriverBoard />
      <Esp32 />
      <Reference />
    </>
  );
}
