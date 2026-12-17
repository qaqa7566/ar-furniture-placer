import * as THREE from 'three';
import { CATALOG, FURNITURE_SETTINGS } from './furniture.js';

// ---------------------------------------------------------------
// Benchmark mode: open the page with ?benchmark at the end of the URL,
// e.g. https://localhost:5173/ar-furniture-placer/?benchmark
//
// AR itself can't run inside a normal page, so this renders the same
// furniture, lights and shadows WITHOUT the camera feed, on a grey
// background. It is a stress test: how does the frame cost grow as
// you place more furniture? It runs several stages (5, 25, 100 items),
// each for a few seconds with the camera orbiting, and records:
//   • frame cost (median / p95) – time to draw one full frame incl. the GPU
//   • max FPS (estimate)        – 1000 ÷ median frame cost
//   • draw calls and triangles  – scene complexity
// Results appear on screen, in the console and in window.__benchmark.
// Options: &seconds=6 (per stage), &stages=5,25,100,200, &merge=0 (unoptimized)
// ---------------------------------------------------------------

export function isBenchmark() {
  return new URLSearchParams(location.search).has('benchmark');
}

export function runBenchmark({ renderer, scene, camera, shadowFloor, sun }) {
  const params = new URLSearchParams(location.search);
  const STAGE_SECONDS = Number(params.get('seconds')) || 4;
  const STAGES = (params.get('stages') || '5,25,100').split(',').map(Number);
  const WARMUP_MS = 700;
  FURNITURE_SETTINGS.merge = params.get('merge') !== '0';

  document.getElementById('intro').hidden = true;
  scene.background = new THREE.Color(0x8a8f96);
  shadowFloor.visible = true;
  shadowFloor.position.y = 0;
  sun.position.set(2, 6, 3);
  sun.target.position.set(0, 0, 0);

  const gl = renderer.getContext();
  const pixel = new Uint8Array(4);
  const panel = document.createElement('pre');
  panel.style.cssText =
    'position:fixed;top:12px;left:12px;margin:0;padding:12px 14px;background:rgba(0,0,0,.75);' +
    'color:#7CFC9A;font:13px/1.45 ui-monospace,Menlo,monospace;border-radius:8px;z-index:1000;white-space:pre';
  document.body.appendChild(panel);

  const items = [];
  const results = [];
  let stageIndex = -1;
  let stageStart = 0;
  let costs = [];
  let info = null;
  let firstFrameMs = null;

  function placeItems(count) {
    for (const obj of items) scene.remove(obj);
    items.length = 0;
    // Spread the furniture over a grid on the "floor", like a furnished room
    const cols = Math.ceil(Math.sqrt(count));
    const spacing = 1.2;
    for (let i = 0; i < count; i++) {
      const obj = CATALOG[i % CATALOG.length].create();
      obj.position.set((i % cols - (cols - 1) / 2) * spacing, 0, (Math.floor(i / cols) - (cols - 1) / 2) * spacing);
      obj.rotation.y = (i * 1.3) % (Math.PI * 2);
      obj.traverse((m) => m.isMesh && (m.castShadow = true));
      scene.add(obj);
      items.push(obj);
    }
    const radius = Math.max(3, cols * spacing * 0.9);
    sun.shadow.camera.left = sun.shadow.camera.bottom = -radius;
    sun.shadow.camera.right = sun.shadow.camera.top = radius;
    sun.shadow.camera.updateProjectionMatrix();
    return radius;
  }

  let radius = 3;
  function nextStage(now) {
    if (stageIndex >= 0) {
      const sorted = [...costs].sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)];
      results.push({
        items: STAGES[stageIndex],
        frames: costs.length,
        frameCostMedianMs: +median.toFixed(2),
        frameCostP95Ms: +sorted[Math.floor(sorted.length * 0.95)].toFixed(2),
        maxFpsEstimate: Math.round(1000 / median),
        drawCalls: info.calls,
        triangles: info.triangles,
      });
    }
    stageIndex++;
    if (stageIndex >= STAGES.length) return finish();
    radius = placeItems(STAGES[stageIndex]);
    stageStart = now;
    costs = [];
    info = null;
  }

  function finish() {
    renderer.setAnimationLoop(null);
    const glInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const r = {
      gpu: glInfo ? gl.getParameter(glInfo.UNMASKED_RENDERER_WEBGL) : 'unknown',
      resolution: `${renderer.domElement.width}x${renderer.domElement.height}`,
      mergedMeshes: FURNITURE_SETTINGS.merge,
      firstFrameMs: Math.round(firstFrameMs),
      stages: results,
    };
    window.__benchmark = r;
    console.log('BENCHMARK_RESULT ' + JSON.stringify(r));
    const rows = results.map(
      (s) =>
        `${String(s.items).padStart(5)}  ${s.frameCostMedianMs.toFixed(2).padStart(8)}  ${s.frameCostP95Ms
          .toFixed(2)
          .padStart(8)}  ${String(s.maxFpsEstimate).padStart(7)}  ${String(s.drawCalls).padStart(6)}  ${s.triangles
          .toLocaleString()
          .padStart(9)}`
    );
    panel.textContent = [
      'AR Furniture Placer — benchmark (no camera feed)',
      `GPU         ${r.gpu}`,
      `Resolution  ${r.resolution}`,
      `Meshes      ${r.mergedMeshes ? 'merged (optimized)' : 'separate (unoptimized, &merge=0)'}`,
      `First frame ${r.firstFrameMs} ms after page start`,
      '',
      'items  median ms   p95 ms  max FPS  draws  triangles',
      ...rows,
    ].join('\n');
  }

  renderer.setAnimationLoop((now) => {
    if (stageIndex < 0) nextStage(now);
    const t = (now - stageStart) / 1000;
    // Orbit like someone walking around the room with their phone
    camera.position.set(Math.sin(t * 0.6) * radius * 1.1, 1.5, Math.cos(t * 0.6) * radius * 1.1);
    camera.lookAt(0, 0.4, 0);

    const t0 = performance.now();
    renderer.render(scene, camera);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); // wait for the GPU
    const cost = performance.now() - t0;
    if (firstFrameMs === null) firstFrameMs = performance.now();

    if (now - stageStart > WARMUP_MS) {
      costs.push(cost);
      if (!info) info = { ...renderer.info.render };
    }
    panel.textContent = `Benchmark running… stage ${stageIndex + 1}/${STAGES.length} (${STAGES[stageIndex]} items)`;
    if (t > STAGE_SECONDS) nextStage(now);
  });
}
