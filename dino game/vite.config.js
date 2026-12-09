import { defineConfig } from 'vite';
import { attachMargieMiddleware } from './server/ai-adapter.js';

function margieApiPlugin() {
  return {
    name: 'margie-ai-api',
    configureServer(server) {
      attachMargieMiddleware(server);
    },
    configurePreviewServer(server) {
      attachMargieMiddleware(server);
    }
  };
}

export default defineConfig({
  plugins: [margieApiPlugin()],
  server: {
    port: 5173,
    strictPort: false
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true
  },
  test: {
    include: ['tests/unit/**/*.test.js'],
    environment: 'node'
  }
});
