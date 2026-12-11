import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    // The Vite dev server; set CYPRESS_BASE_URL=http://localhost:8080 to test
    // the Docker build instead.
    baseUrl: 'http://localhost:5173',
    // Desktop width: the test logs out from the top bar, which phones hide.
    viewportWidth: 1280,
    viewportHeight: 800,
    supportFile: false,
    video: false,
  },
});
