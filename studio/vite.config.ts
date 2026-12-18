import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { olos } from '../vite-plugins/olos.mjs';

const project = resolve(__dirname, '..');

/**
 * Checked-in development harness for the visualizer. Its local music is ignored, and the harness is
 * never built or deployed with the public site.
 *
 * It drives `startKernel` against a plain `<audio>` element, which bypasses HLS, the playback engine,
 * the React player, and the availability gate — none of which are what you are looking at when you
 * are judging whether the picture moves.
 */
export default defineConfig({
    plugins: [olos(), react()],
    root: __dirname,
    publicDir: false,
    server: {
        port: 26010,
        host: '0.0.0.0',
        strictPort: true,
        fs: {
            // The lab imports the visualizer from `../src`, which is outside the Vite root.
            allow: [project],
        },
    },
});
