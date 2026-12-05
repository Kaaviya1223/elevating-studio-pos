import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The React app lives in src/client.
// "npm run build" (and postinstall) writes the built files to /dist,
// which Express then serves.
export default defineConfig({
  root: 'src/client',
  plugins: [react()],
  build: {
    outDir: '../../dist',
    emptyOutDir: true,
  },
});
