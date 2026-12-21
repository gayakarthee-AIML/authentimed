import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { rig, userCamera } from '../animations/rig';
import { setState } from '../hooks/store';
import { Device } from '../models/Device';
import { AnnotationProjector } from './Annotations';
import { Laptop } from './Laptop';
import { LightPaths } from './LightPaths';
import { Twins } from './Twins';
import { Wiring } from './Wiring';

/** One scene for the whole presentation. Stages only move numbers in the rig. */
export function Scene({ onLost }: { onLost: () => void }) {
  const layer = useRef<HTMLDivElement>(null!);
  const [dpr, setDpr] = useState(() => Math.min(devicePixelRatio || 1, 1.75));
  useDragCamera(layer);
  return (
    <div ref={layer} className="scene-layer" aria-hidden="true">
      <Canvas
        shadows
        dpr={dpr}
        camera={{ fov: 24, near: 0.5, far: 160 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 1.05;
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            onLost();
          });
        }}
      >
        <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(0.8, d * 0.8))} flipflops={2} />
        <Studio />
        <Device />
        <Wiring />
        <LightPaths />
        <Laptop />
        <Twins />
        <CameraRig layer={layer} />
        <AnnotationProjector />
      </Canvas>
    </div>
  );
}

/** Presenter can orbit and zoom at any time. The offsets reset on the next stage. */
function useDragCamera(layer: React.RefObject<HTMLDivElement>) {
  useEffect(() => {
    const el = layer.current!;
    let last: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!last) return;
      userCamera.az -= ((e.clientX - last.x) / innerWidth) * 4;
      userCamera.el = THREE.MathUtils.clamp(userCamera.el + ((e.clientY - last.y) / innerHeight) * 2, -1.2, 1.2);
      last = { x: e.clientX, y: e.clientY };
    };
    const up = () => (last = null);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      userCamera.zoom = THREE.MathUtils.clamp(userCamera.zoom * Math.exp(e.deltaY * 0.001), 0.45, 1.7);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
    };
  }, [layer]);
}

function CameraRig({ layer }: { layer: React.RefObject<HTMLDivElement> }) {
  const { gl, scene, camera, size } = useThree();
  const first = useRef(true);
  const soft = useRef({ az: 0, el: 0, zoom: 1 });

  // Priority 1 takes over rendering, which lets graph-only stages skip the GPU entirely.
  useFrame((_, dt) => {
    layer.current!.style.opacity = String(rig.canvas);
    layer.current!.style.pointerEvents = rig.canvas > 0.5 ? 'auto' : 'none';
    if (rig.canvas < 0.01 && !first.current) return;

    const k = 1 - Math.exp(-dt * 10);
    const s = soft.current;
    s.az += (userCamera.az - s.az) * k;
    s.el += (userCamera.el - s.el) * k;
    s.zoom += (userCamera.zoom - s.zoom) * k;

    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const wide = aspect >= 1.2;
    // Narrow windows step back so the device still fits, and drop the sideways offset.
    const r = rig.r * s.zoom * (aspect < 1.6 ? Math.min(2.6, 1.6 / aspect) * (wide ? 1 : 0.86) : 1);
    const az = rig.az + s.az;
    const el = THREE.MathUtils.clamp(rig.el + s.el, -1.35, 1.45);
    cam.position.set(
      rig.tx + r * Math.sin(az) * Math.cos(el),
      rig.ty + r * Math.sin(el),
      rig.tz + r * Math.cos(az) * Math.cos(el),
    );
    if (rig.el >= 0) cam.position.y = Math.max(cam.position.y, 0.4);
    cam.lookAt(rig.tx, rig.ty, rig.tz);
    const sx = wide ? rig.sx : 0;
    const sy = wide ? rig.sy : 0.17;
    cam.setViewOffset(size.width, size.height, -sx * size.width, sy * size.height, size.width, size.height);
    cam.updateMatrixWorld();

    gl.render(scene, cam);
    if (first.current) {
      first.current = false;
      requestAnimationFrame(() => setState({ ready: true }));
    }
  }, 1);
  return null;
}

/** Softboxes and a restrained blue rim. All local, no HDR download. */
function Studio() {
  const key = useRef<THREE.SpotLight>(null!);
  const rim = useRef<THREE.DirectionalLight>(null!);
  const violet = useRef<THREE.DirectionalLight>(null!);
  const pool = useRef<THREE.MeshBasicMaterial>(null!);
  const scene = useThree((s) => s.scene);
  const glow = useMemo(() => radial([[0, 'rgba(58,84,140,0.55)'], [0.4, 'rgba(34,52,96,0.22)'], [1, 'rgba(0,0,0,0)']]), []);
  const contact = useMemo(() => radial([[0, 'rgba(0,0,0,0.95)'], [0.55, 'rgba(0,0,0,0.75)'], [1, 'rgba(0,0,0,0)']]), []);

  useFrame(() => {
    const s = rig.studio;
    scene.environmentIntensity = 0.05 + s * 0.85;
    // The key light arrives late, so the silhouette is seen first.
    key.current.intensity = 4200 * s * s;
    rim.current.intensity = 0.3 + 1.1 * s;
    violet.current.intensity = 0.45 * s;
    pool.current.opacity = 0.75 * s;
  });

  return (
    <>
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#04060b']} />
        <Lightformer intensity={3.2} position={[0, 9, 2]} rotation-x={Math.PI / 2} scale={[14, 5, 1]} />
        <Lightformer intensity={2.4} position={[-10, 4, 4]} rotation-y={Math.PI / 2.4} scale={[10, 2.4, 1]} color="#dfe8ff" />
        <Lightformer intensity={1.8} position={[10, 3, 3]} rotation-y={-Math.PI / 2.3} scale={[9, 1.4, 1]} color="#8fb0ff" />
        <Lightformer intensity={1.1} position={[0, 2, 12]} rotation-y={Math.PI} scale={[16, 0.8, 1]} />
      </Environment>
      <spotLight
        ref={key}
        position={[-9, 22, 14]}
        angle={0.62}
        penumbra={1}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-near={8}
        shadow-camera-far={50}
      />
      <directionalLight ref={rim} position={[12, 7, -12]} color="#a9bfee" />
      <directionalLight ref={violet} position={[-14, 5, -9]} color="#8a6bff" />
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.03, 0]} renderOrder={-3}>
        <planeGeometry args={[64, 64]} />
        <meshBasicMaterial ref={pool} map={glow} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]} scale={[15, 11.5, 1]} renderOrder={-2}>
        <planeGeometry />
        <meshBasicMaterial map={contact} transparent depthWrite={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, 0]} receiveShadow renderOrder={-1}>
        <planeGeometry args={[70, 70]} />
        <shadowMaterial opacity={0.5} depthWrite={false} />
      </mesh>
    </>
  );
}

function radial(stops: [number, string][]) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
