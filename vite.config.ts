import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Static build: `npm run build` writes index.html, assets, images and .htaccess into dist/.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
