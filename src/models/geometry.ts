import * as THREE from 'three';

interface Corners { tl: number; tr: number; br: number; bl: number }

/** Rounded rectangle in the XZ footprint of the device, given as x0..x1 by z0..z1. */
export function footprint(x0: number, x1: number, z0: number, z1: number, c: Corners | number) {
  const k = typeof c === 'number' ? { tl: c, tr: c, br: c, bl: c } : c;
  const s = new THREE.Shape();
  s.moveTo(x0 + k.bl, z0);
  s.lineTo(x1 - k.br, z0);
  s.absarc(x1 - k.br, z0 + k.br, k.br, -Math.PI / 2, 0, false);
  s.lineTo(x1, z1 - k.tr);
  s.absarc(x1 - k.tr, z1 - k.tr, k.tr, 0, Math.PI / 2, false);
  s.lineTo(x0 + k.tl, z1);
  s.absarc(x0 + k.tl, z1 - k.tl, k.tl, Math.PI / 2, Math.PI, false);
  s.lineTo(x0, z0 + k.bl);
  s.absarc(x0 + k.bl, z0 + k.bl, k.bl, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** Extrudes a footprint upwards from y0 to y1, with a small machined edge. */
export function slab(shape: THREE.Shape, y0: number, y1: number, bevel = 0.05) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: y1 - y0 - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 14,
  });
  g.rotateX(Math.PI / 2);
  g.translate(0, y1 - bevel, 0);
  return g;
}

/** Biconvex tablet with a bevelled band, 13 mm across. */
export function tabletGeometry(radius = 0.65, band = 0.13, dome = 0.12) {
  const pts: THREE.Vector2[] = [];
  const arc = 14;
  for (let i = 0; i <= arc; i++) {
    const r = (i / arc) * (radius - 0.035);
    pts.push(new THREE.Vector2(r, -band - dome * (1 - (r / radius) ** 2)));
  }
  pts.push(new THREE.Vector2(radius, -band + 0.03), new THREE.Vector2(radius, band - 0.03));
  for (let i = arc; i >= 0; i--) {
    const r = (i / arc) * (radius - 0.035);
    pts.push(new THREE.Vector2(r, band + dome * (1 - (r / radius) ** 2)));
  }
  return new THREE.LatheGeometry(pts, 56);
}

/** 5 mm through-hole LED body pointing along +y. */
export function ledGeometry() {
  const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(0.29, 0), new THREE.Vector2(0.29, 0.1), new THREE.Vector2(0.25, 0.11), new THREE.Vector2(0.25, 0.52)];
  for (let i = 1; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2);
    pts.push(new THREE.Vector2(0.25 * Math.cos(a), 0.52 + 0.25 * Math.sin(a)));
  }
  return new THREE.LatheGeometry(pts, 28);
}
