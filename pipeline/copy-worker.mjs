// The map library reads tiles in a worker file, which has to be served from our own address.
import fs from 'node:fs';
fs.mkdirSync('public/vendor', { recursive: true });
fs.copyFileSync('node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs', 'public/vendor/maplibre-worker.mjs');
