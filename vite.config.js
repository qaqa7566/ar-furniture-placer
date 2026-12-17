import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig({
  // GitHub Pages serves the site at https://<username>.github.io/ar-furniture-placer/
  base: '/ar-furniture-placer/',
  // HTTPS + network access so you can open the dev server on your phone/headset
  // (WebXR only works on https:// pages or localhost)
  plugins: [basicSsl()],
  server: { host: true },
});
