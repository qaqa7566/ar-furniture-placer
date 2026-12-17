import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------------------------------------------------------------
// Simple furniture built from basic shapes, at REAL size in meters.
// Later, swap these for real 3D models (.glb) with GLTFLoader:
//   import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
// Each create() returns a Group whose origin is at floor level.
// ---------------------------------------------------------------

const mat = (color, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness });

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  return m;
}

function cyl(rTop, rBottom, h, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, 24), material);
  m.position.set(x, y, z);
  return m;
}

function chair() {
  const g = new THREE.Group();
  const wood = mat(0x8d6e63);
  g.add(box(0.45, 0.05, 0.45, wood, 0, 0.45, 0)); // seat
  g.add(box(0.45, 0.45, 0.04, wood, 0, 0.7, -0.205)); // back
  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
    g.add(box(0.04, 0.45, 0.04, wood, x, 0.225, z)); // legs
  }
  return g;
}

function table() {
  const g = new THREE.Group();
  const wood = mat(0xbcaaa4);
  g.add(box(1.2, 0.04, 0.7, wood, 0, 0.73, 0));
  for (const [x, z] of [[-0.55, -0.3], [0.55, -0.3], [-0.55, 0.3], [0.55, 0.3]]) {
    g.add(box(0.05, 0.71, 0.05, mat(0x5d4037), x, 0.355, z));
  }
  return g;
}

function sofa() {
  const g = new THREE.Group();
  const fabric = mat(0x546e7a, 0.95);
  g.add(box(1.8, 0.4, 0.8, fabric, 0, 0.2, 0)); // base
  g.add(box(1.8, 0.45, 0.2, fabric, 0, 0.62, -0.3)); // back
  g.add(box(0.2, 0.25, 0.8, fabric, -0.8, 0.52, 0)); // arms
  g.add(box(0.2, 0.25, 0.8, fabric, 0.8, 0.52, 0));
  g.add(box(0.78, 0.1, 0.55, mat(0x78909c, 0.95), -0.4, 0.45, 0.08)); // cushions
  g.add(box(0.78, 0.1, 0.55, mat(0x78909c, 0.95), 0.4, 0.45, 0.08));
  return g;
}

function lamp() {
  const g = new THREE.Group();
  g.add(cyl(0.15, 0.15, 0.03, mat(0x212121), 0, 0.015, 0)); // base
  g.add(cyl(0.015, 0.015, 1.4, mat(0x9e9e9e), 0, 0.72, 0)); // pole
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.22, 0.3, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xfff3e0, side: THREE.DoubleSide, emissive: 0xffe0b2, emissiveIntensity: 0.4 })
  );
  shade.position.y = 1.5;
  g.add(shade);
  return g;
}

function plant() {
  const g = new THREE.Group();
  g.add(cyl(0.16, 0.12, 0.3, mat(0xd84315), 0, 0.15, 0)); // pot
  const leaves = mat(0x388e3c, 0.9);
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), leaves);
    leaf.scale.set(1, 1.8, 0.4);
    const a = (i / 7) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.1, 0.5 + (i % 2) * 0.12, Math.sin(a) * 0.1);
    leaf.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    g.add(leaf);
  }
  return g;
}

// ---------------------------------------------------------------
// Performance: each item is built from 5–9 small meshes, and every mesh
// costs a separate draw call (twice, with shadows). merge() bakes each
// part's colour into the geometry and joins all plain parts into ONE mesh,
// so most items cost 1 draw call instead of 5–9.
// Set FURNITURE_SETTINGS.merge = false to compare (benchmark: &merge=0).
// ---------------------------------------------------------------
export const FURNITURE_SETTINGS = { merge: true };

const mergedMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });

function merge(group) {
  group.updateMatrixWorld(true);
  const plain = [];
  const keep = [];
  group.traverse((m) => {
    if (!m.isMesh) return;
    // Parts with special materials (glowing, double-sided) stay separate
    const special = m.material.emissive.getHex() !== 0 || m.material.side !== THREE.FrontSide;
    (special ? keep : plain).push(m);
  });

  const geometries = plain.map((m) => {
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
    const c = m.material.color;
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) colors.set([c.r, c.g, c.b], i);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  });

  const result = new THREE.Group();
  result.add(new THREE.Mesh(mergeGeometries(geometries), mergedMaterial));
  for (const m of keep) {
    const copy = m.clone();
    copy.matrix.copy(m.matrixWorld).decompose(copy.position, copy.quaternion, copy.scale);
    result.add(copy);
  }
  return result;
}

const build = (fn) => () => (FURNITURE_SETTINGS.merge ? merge(fn()) : fn());

export const CATALOG = [
  { id: 'chair', name: 'Chair', emoji: '🪑', create: build(chair) },
  { id: 'table', name: 'Table', emoji: '🍽️', create: build(table) },
  { id: 'sofa', name: 'Sofa', emoji: '🛋️', create: build(sofa) },
  { id: 'lamp', name: 'Lamp', emoji: '💡', create: build(lamp) },
  { id: 'plant', name: 'Plant', emoji: '🪴', create: build(plant) },
];
