import { loadEnv, type Connect, type ResolvedConfig } from 'vite';
import account from './api/account.ts';
import product from './api/product.ts';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

function useServerSettings(config: ResolvedConfig) {
  const settings = loadEnv(config.mode, config.envDir, '');
  if (settings.VITE_SUPABASE_URL)
    process.env.VITE_SUPABASE_URL ??= settings.VITE_SUPABASE_URL;
  if (settings.SUPABASE_SECRET_KEY)
    process.env.SUPABASE_SECRET_KEY ??= settings.SUPABASE_SECRET_KEY;
}
const appApi: Connect.NextHandleFunction = (req, res, next) => {
  if (req.url?.split('?')[0] === '/api/product') void product(req, res);
  else if (req.url?.split('?')[0] === '/api/account') void account(req, res);
  else next();
};
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'zaeme-serverfunktionen',
      configureServer(server) {
        useServerSettings(server.config);
        server.middlewares.use(appApi);
      },
      configurePreviewServer(server) {
        useServerSettings(server.config);
        server.middlewares.use(appApi);
      },
    },
  ],
  build: { license: { fileName: 'drittlizenzen.txt' } },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
});
