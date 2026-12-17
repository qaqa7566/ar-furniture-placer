# 🛋️ AR Furniture Placer

Place life-size furniture in your real room with your phone's camera, built with **Three.js** and **WebXR** (augmented reality in the browser, no app install).

**🔗 Live demo:** https://qaqa7566.github.io/ar-furniture-placer/

<!-- Add a GIF or screenshot here once you have one, e.g. ![demo](docs/demo.gif) -->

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

## Project structure

```
src/
  main.js       – AR session, hit-test reticle, tap-to-place, UI buttons
  furniture.js  – furniture catalog (built from boxes/cylinders, in meters)
```

## Roadmap

- [x] Phase 1 – Find surfaces with hit-test, show reticle
- [x] Phase 2 – Furniture catalog, real-world scale
- [x] Phase 4 – Shadows on the real floor
- [ ] Phase 2 – Replace shapes with real `.glb` models (GLTFLoader)
- [ ] Phase 3 – Tap a placed object to select it, drag to move, scale
- [ ] Phase 4 – Light estimation, anchors
- [ ] Phase 5 – iPhone fallback with `<model-viewer>` + Quick Look
- [ ] Stretch – Screenshot button, save room layout

## What I learned

<!-- Write 3–5 honest points here as you build: problems you hit and how you solved them. -->

## Credits

<!-- List every 3D model you add, with its author and license. -->
