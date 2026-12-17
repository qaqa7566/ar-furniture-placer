# 🛋️ AR Furniture Placer

Place life-size furniture in your real room with your phone's camera, built with **Three.js** and **WebXR** (augmented reality in the browser, no app install).

**🔗 Live demo:** https://qaqa7566.github.io/ar-furniture-placer/

![The furniture catalog rendered with shadows](docs/screenshot.png)

_Rendered without the camera feed. In AR the furniture sits on your real floor. Add a phone recording here as `docs/demo.gif`._

## Features

- 📍 Detects the floor and shows a ring (reticle) where furniture will go
- 👆 Tap to place a chair, table, sofa, lamp or plant at **real-world size**
- ⟲ Rotate, ↶ undo and ✕ clear with on-screen buttons
- 🌑 Soft shadows on the real floor so objects look grounded
- No 3D model files needed yet: furniture is built from simple shapes in code

## Requirements

- An **Android phone with ARCore** support ([device list](https://developers.google.com/ar/devices))
- **Chrome** for Android
- iPhone Safari does not support WebXR AR yet (see roadmap)

## Tech stack

- [Three.js](https://threejs.org/) for 3D rendering
- WebXR **hit-test** and **dom-overlay** features
- [Vite](https://vite.dev/) for the dev server and build
- GitHub Actions + GitHub Pages for deployment

## Run it locally

```bash
npm install
npm run dev
```

To test on your phone, use one of these:

1. **Same Wi-Fi:** open the `Network:` URL that `npm run dev` prints on your phone and accept the certificate warning.
2. **USB cable (more reliable):** enable USB debugging on the phone, then run
   `adb reverse tcp:5173 tcp:5173` and open `https://localhost:5173/ar-furniture-placer/` on the phone.
   Debug it from `chrome://inspect` on your computer.

## Benchmark

AR can't run in a normal page, so `?benchmark` renders the same furniture, lights and shadows **without the camera feed** and stress-tests how the cost grows as you place more furniture. It runs 3 stages (5, 25 and 100 items), with the camera orbiting the furniture for 4 seconds each (after a 0.7 s warm-up). Results appear on screen, in the console (`BENCHMARK_RESULT {...}`) and in `window.__benchmark`.

Options: `&seconds=6` changes the time per stage, and `&stages=5,25,100,200` changes the item counts.

- **Frame cost** is the time to draw one full frame, including waiting for the GPU (it isn't capped by the screen's refresh rate).
- **Max FPS (est.)** is 1000 ÷ median frame cost.

**Build size:** 544 kB JS (136 kB gzipped). No model or image downloads.

**Optimization: merging meshes.** Each furniture item is built from 5–9 small meshes, and each mesh used to be a separate draw call, drawn twice (once for the shadow map, once for the screen). `merge()` in `furniture.js` now bakes each part's color into the geometry and joins the plain parts into **one mesh per item**. Add `&merge=0` to the URL to run the old, unoptimized version for comparison.

**Results: cloud VM, software rendering (no GPU, worst case)**, 1280×720, average of 3 runs per version.

| Items placed | Draw calls before → after | Frame cost median before → after | Frame cost p95 before → after | Max FPS (est.) before → after |
|---|---|---|---|---|
| 5 | 57 → **13** (−77%) | 44.5 → 45.3 ms | 53.1 → 57.3 ms | 23 → 22 |
| 25 | 281 → **61** (−78%) | 61.2 → 56.7 ms (−7%) | 72.2 → 73.5 ms | 16 → 18 |
| 100 | 1,121 → **241** (−79%) | 93.6 → **79.0 ms (−16%)** | 113.0 → **96.1 ms (−15%)** | 11 → 13 |

The triangle count is unchanged (3,434 / 17,162 / 68,642). On this machine there's no GPU, so drawing pixels dominates and the frame-time gain only shows up at high item counts. Draw calls are a CPU and driver cost, so the gain is bigger on real GPUs (see below).

**Results: MacBook Pro, Apple M5 Pro GPU (Metal)**, 2048×1536, average of 2 runs per version.

| Items placed | Draw calls before → after | Frame cost median before → after | Frame cost p95 before → after | Max FPS (est.) before → after |
|---|---|---|---|---|
| 5 | 57 → 13 | 3.7 → 3.3 ms (−11%) | 4.3 → 4.0 ms | 275 → 308 |
| 25 | 281 → 61 | 5.1 → **3.7 ms (−27%)** | 5.7 → 4.2 ms | 198 → 270 |
| 100 | 1,121 → 241 | 8.6 → **5.1 ms (−41%)** | 9.5 → 5.5 ms | 117 → 198 |

With a real GPU, draw calls are the bottleneck, so cutting them by 79% makes a 100-item room render **41% faster**. That's much more than the 16% on the software renderer.

**Results: phone** (the real AR target)

| Device | GPU | Version | 5 items | 25 items | 100 items |
|---|---|---|---|---|---|
| _your Android phone_ | | before / after | | | |

![Benchmark with 100 items](docs/benchmark.png)

**Next optimization:** use `InstancedMesh` when the same item is placed many times. That would turn 100 items into about 5–10 draw calls.

## Project structure

```
src/
  main.js       – AR session, hit-test reticle, tap-to-place, UI buttons
  furniture.js  – furniture catalog (built from boxes/cylinders, in meters)
  benchmark.js  – ?benchmark mode: stress test with 5 / 25 / 100 items (&merge=0 = unoptimized)
```

## Roadmap

- [x] Phase 1 – Find surfaces with hit-test, show reticle
- [x] Phase 2 – Furniture catalog, real-world scale
- [x] Phase 4 – Shadows on the real floor
- [ ] Phase 2 – Replace shapes with real `.glb` models (GLTFLoader)
- [ ] Phase 3 – Tap a placed object to select it, drag to move, scale
- [ ] Phase 4 – Light estimation, anchors
- [ ] Phase 5 – iPhone fallback with `<model-viewer>` + Quick Look
- [x] Benchmark mode (`?benchmark`)
- [x] Performance – merge meshes per item (−79% draw calls)
- [ ] Performance – instancing
- [ ] Stretch – Screenshot button, save room layout

## What I learned

<!-- Write 3–5 honest points here as you build: problems you hit and how you solved them. -->

## Credits

<!-- List every 3D model you add, with its author and license. -->
