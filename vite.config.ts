import { fileURLToPath, URL } from 'node:url';

import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import ui from '@nuxt/ui/vite';

// https://vite.dev/config/
export default defineConfig({
  // Relative base so the built app works from any sub-path (e.g. GitHub Pages).
  base: './',
  plugins: [
    vue(),
    // Nuxt UI (https://ui.nuxt.com/docs/getting-started/installation/vue).
    ui({
      // Components and composables are imported explicitly in each file
      // (no auto-import globals), so the type checker and ESLint see every dependency.
      components: false,
      autoImport: false,
      // Single-page app: no vue-router.
      router: false,
      // The app always uses the dark chess.com-like theme (set on <html> in index.html).
      colorMode: false,
      ui: {
        colors: { primary: 'chess', neutral: 'stone' },
      },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        // Third-party code in separate, long-cached chunks.
        codeSplitting: {
          groups: [
            { name: 'vue', test: /node_modules[\\/]@?vue/ },
            {
              name: 'nuxt-ui',
              test: /node_modules[\\/](@nuxt|reka-ui|@vueuse|@floating-ui|tailwind)/,
            },
            { name: 'vendor', test: /node_modules/ },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('src', import.meta.url)),
    },
  },
});
