import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  // For GitHub Pages deployment, use repo name as base path
  // e.g., https://username.github.io/repo-name/ -> base should be '/repo-name/'
  // In development mode, use '/' to avoid API routing issues
  const isProduction = mode === 'production';
  const defaultBase = isProduction ? '/ShellLens/' : '/';
  return {
    base: env.VITE_BASE_PATH || defaultBase,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
