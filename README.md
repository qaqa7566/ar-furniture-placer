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

**Results: cloud VM, software rendering (no GPU, worst case)**, 1280×720, average of 3 runs. First frame drawn 196–695 ms after page start.

| Items placed | Frame cost median | Frame cost p95 | Max FPS (est.) | Draw calls | Triangles |
|---|---|---|---|---|---|
| 5 | 46.4 ms | 58.2 ms | 21 | 57 | 3,434 |
| 25 | 62.2 ms | 75.5 ms | 16 | 281 | 17,162 |
| 100 | 92.9 ms | 100.7 ms | 11 | 1,121 | 68,642 |

**Results: real phone**

| Device | GPU | 5 items | 25 items | 100 items |
|---|---|---|---|---|
| _your Android phone_ | | | | |

![Benchmark with 100 items](docs/benchmark.png)

**What the numbers show:** draw calls grow by about **11 per item**, because each piece of furniture is 5–9 separate meshes and each mesh is drawn twice (once for the shadow map, once for the screen). Draw calls, not triangles, are what will slow a phone down first. Optimization ideas for later:

- Merge each item's meshes into one (`BufferGeometryUtils.mergeGeometries`)
- Use `InstancedMesh` when the same item is placed many times

## Project structure

```
src/
  main.js       – AR session, hit-test reticle, tap-to-place, UI buttons
  furniture.js  – furniture catalog (built from boxes/cylinders, in meters)
  benchmark.js  – ?benchmark mode: stress test with 5 / 25 / 100 items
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
- [ ] Performance – merge meshes / instancing to cut draw calls
- [ ] Stretch – Screenshot button, save room layout

## What I learned

<!-- Write 3–5 honest points here as you build: problems you hit and how you solved them. -->

## Credits

<!-- List every 3D model you add, with its author and license. -->
