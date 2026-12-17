import * as THREE from 'three';
import { ARButton } from 'three/addons/webxr/ARButton.js';
import { CATALOG } from './furniture.js';
import { isBenchmark, runBenchmark } from './benchmark.js';

// ---------- Renderer, scene, camera ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.01, 40);

scene.add(new THREE.HemisphereLight(0xffffff, 0xbbbbff, 2));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(1, 4, 2);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);
scene.add(sun.target);

// Invisible floor that only shows shadows -> makes furniture look "grounded"
const shadowFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2),
  new THREE.ShadowMaterial({ opacity: 0.3 })
);
shadowFloor.receiveShadow = true;
shadowFloor.visible = false;
scene.add(shadowFloor);

// ---------- Reticle (ring that follows the detected floor) ----------
const reticle = new THREE.Mesh(
  new THREE.RingGeometry(0.1, 0.13, 32).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffffff })
);
reticle.matrixAutoUpdate = false;
reticle.visible = false;
scene.add(reticle);

// ---------- UI (HTML shown on top of the camera view) ----------
const ui = document.getElementById('ui');
const catalogEl = document.getElementById('catalog');
const hint = document.getElementById('hint');
let selectedType = CATALOG[0].id;
const placed = [];

for (const item of CATALOG) {
  const btn = document.createElement('button');
  btn.textContent = `${item.emoji} ${item.name}`;
  btn.dataset.id = item.id;
  btn.onclick = () => {
    selectedType = item.id;
    for (const b of catalogEl.children) b.classList.toggle('active', b.dataset.id === item.id);
  };
  catalogEl.appendChild(btn);
}
catalogEl.firstChild.classList.add('active');

const last = () => placed[placed.length - 1];
document.getElementById('rotate-left').onclick = () => last() && (last().rotation.y += Math.PI / 4);
document.getElementById('rotate-right').onclick = () => last() && (last().rotation.y -= Math.PI / 4);
document.getElementById('undo').onclick = () => last() && scene.remove(placed.pop());
document.getElementById('clear').onclick = () => {
  while (placed.length) scene.remove(placed.pop());
};

// Taps on the HTML buttons should NOT also place furniture
ui.addEventListener('beforexrselect', (e) => e.preventDefault());

// ---------- Start AR ----------
const arButton = ARButton.createButton(renderer, {
  requiredFeatures: ['hit-test'],
  optionalFeatures: ['dom-overlay'],
  domOverlay: { root: ui },
});
document.body.appendChild(arButton);

// Show a helpful message on devices without WebXR AR (e.g. iPhone, desktop)
if (!navigator.xr) {
  document.getElementById('unsupported').hidden = false;
} else {
  navigator.xr.isSessionSupported('immersive-ar').then((ok) => {
    if (!ok) document.getElementById('unsupported').hidden = false;
  });
}

// ---------- Tap to place ----------
const controller = renderer.xr.getController(0);
controller.addEventListener('select', () => {
  if (!reticle.visible) return;
  const item = CATALOG.find((c) => c.id === selectedType);
  const obj = item.create();
  reticle.matrix.decompose(obj.position, obj.quaternion, new THREE.Vector3());
  // Turn the object to face the camera (only around the vertical axis)
  const camPos = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
  obj.rotation.set(0, Math.atan2(camPos.x - obj.position.x, camPos.z - obj.position.z), 0);
  obj.traverse((m) => m.isMesh && (m.castShadow = true));
  scene.add(obj);
  placed.push(obj);

  // Put the shadow floor at the height of the real floor
  shadowFloor.position.y = obj.position.y;
  shadowFloor.visible = true;
  sun.position.set(obj.position.x + 1, obj.position.y + 4, obj.position.z + 2);
  sun.target.position.copy(obj.position);
});
scene.add(controller);

// ---------- Hit testing ----------
let hitTestSource = null;
let hitTestRequested = false;

renderer.xr.addEventListener('sessionstart', () => (ui.hidden = false));
renderer.xr.addEventListener('sessionend', () => {
  ui.hidden = true;
  hitTestSource = null;
  hitTestRequested = false;
});

renderer.setAnimationLoop((timestamp, frame) => {
  if (frame) {
    const referenceSpace = renderer.xr.getReferenceSpace();
    const session = renderer.xr.getSession();

    if (!hitTestRequested) {
      session.requestReferenceSpace('viewer').then((viewerSpace) => {
        session.requestHitTestSource({ space: viewerSpace }).then((source) => (hitTestSource = source));
      });
      session.addEventListener('end', () => {
        hitTestRequested = false;
        hitTestSource = null;
      });
      hitTestRequested = true;
    }

    if (hitTestSource) {
      const hits = frame.getHitTestResults(hitTestSource);
      if (hits.length) {
        const pose = hits[0].getPose(referenceSpace);
        reticle.visible = true;
        reticle.matrix.fromArray(pose.transform.matrix);
        hint.textContent = 'Tap to place';
      } else {
        reticle.visible = false;
        hint.textContent = 'Move your phone slowly to find the floor…';
      }
    }
  }
  renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- Benchmark mode (add ?benchmark to the URL) ----------
if (isBenchmark()) {
  arButton.remove();
  runBenchmark({ renderer, scene, camera, shadowFloor, sun });
}
