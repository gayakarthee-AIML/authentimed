import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `--mode single` writes one self-contained HTML file that opens by double-click, no server needed.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwindcss(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    chunkSizeWarningLimit: 1600,
    copyPublicDir: mode !== 'single',
    ...(mode === 'single'
      ? {}
      : { rollupOptions: { output: { manualChunks: { three: ['three', '@react-three/fiber'] } } } }),
  },
}));
