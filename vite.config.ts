import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { olos } from './vite-plugins/olos.mjs';

export default defineConfig({
    plugins: [olos(), react()],
    publicDir: false,
    build: {
        lib: { entry: { index: 'src/index.ts', kernel: 'src/kernel.ts' }, formats: ['es'] },
        rollupOptions: { external: ['react', 'react-dom', 'react/jsx-runtime'] },
    },
});
