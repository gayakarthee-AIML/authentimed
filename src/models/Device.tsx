import { useGLTF } from '@react-three/drei';
import { Component, Suspense, useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import type { PartId } from '../types';
import { MODEL } from './modelConfig';
import { Part } from './Part';
import { ProceduralDevice } from './ProceduralDevice';

/** `?model=path/to/file.glb` previews a CAD export without editing any code. */
const override = new URLSearchParams(location.search).get('model');
const url = override ?? MODEL.url;
const useFile = override !== null || MODEL.source === 'glb';

function GltfDevice() {
  // Draco and meshopt are off so that no decoder is ever fetched from a CDN.
  const { scene } = useGLTF(url, false, false);
  const parts = useMemo(() => {
    const root = scene.clone(true);
    root.scale.multiplyScalar(MODEL.scale);
    root.position.set(...MODEL.position);
    root.rotation.set(...MODEL.rotation);
    root.updateMatrixWorld(true);
    return (Object.entries(MODEL.nodes) as [PartId, string][]).flatMap(([id, name]) => {
      const node = root.getObjectByName(name);
      if (!node) {
        console.warn(`[AuthentiMed] "${name}" not found in ${url}; part "${id}" is skipped.`);
        return [];
      }
      // Bake the parents' transforms, so nested CAD assemblies land in the right place.
      const world = node.matrixWorld.clone();
      node.removeFromParent();
      world.decompose(node.position, node.quaternion, node.scale);
      node.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
      });
      return [{ id, node }];
    });
  }, [scene]);
  return parts.map(({ id, node }) => (
    <Part key={id} id={id}>
      <primitive object={node} />
    </Part>
  ));
}

class FallBackToProcedural extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch(e: Error) {
    console.error(`[AuthentiMed] Could not load ${url}. Showing the conceptual model instead.`, e);
  }
  render = () => (this.state.failed ? <ProceduralDevice /> : this.props.children);
}

/** The one component the scene uses. It never needs to know where the geometry came from. */
export function Device() {
  if (!useFile) return <ProceduralDevice />;
  return (
    <FallBackToProcedural>
      <Suspense fallback={null}>
        <GltfDevice />
      </Suspense>
    </FallBackToProcedural>
  );
}
