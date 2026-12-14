import { defineConfig, type Plugin } from 'vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import fs from 'node:fs';

function permissionsSyncPlugin(): Plugin {
  const cacheFile = path.resolve(__dirname, '.erp_permissions.json');
  let inMemory: Record<string, unknown> = {};

  try {
    if (fs.existsSync(cacheFile)) {
      inMemory = JSON.parse(fs.readFileSync(cacheFile, 'utf-8'));
    }
  } catch {
    // ignore
  }

  return {
    name: 'permissions-sync-plugin',
    configureServer(server) {
      server.middlewares.use('/__erp_permissions', (req, res) => {
        // SECURITY FIX: Restrict to local origin to mitigate CSRF/DNS rebinding attacks
        const host = req.headers.host || '';
        if (!host.startsWith('localhost') && !host.startsWith('127.0.0.1')) {
          res.statusCode = 403;
          res.setHeader('Content-Type', 'application/json');
          return res.end(JSON.stringify({ error: 'Access restricted to localhost' }));
        }

        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => (body += chunk));
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body);
              // Validate schema: must be an object with route path keys and array values
              if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
                throw new Error('Invalid permissions structure');
              }
              for (const [key, val] of Object.entries(parsed)) {
                if (!key.startsWith('/') || !Array.isArray(val)) {
                  throw new Error(`Invalid permission entry for route: ${key}`);
                }
              }
              inMemory = parsed;
              fs.writeFileSync(cacheFile, JSON.stringify(inMemory, null, 2));
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true }));
            } catch (err) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({ error: err instanceof Error ? err.message : 'Invalid payload' })
              );
            }
          });
        } else {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(inMemory));
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  publicDir: 'public',
  plugins: [
    react(),
    tailwindcss(),
    babel({ presets: [reactCompilerPreset()] }),
    permissionsSyncPlugin(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    target: 'esnext',
    minify: 'esbuild',
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (
              id.includes('react') ||
              id.includes('react-dom') ||
              id.includes('react-router-dom')
            ) {
              return 'vendor-react';
            }
            if (
              id.includes('primereact') ||
              id.includes('primeicons') ||
              id.includes('lucide-react') ||
              id.includes('framer-motion')
            ) {
              return 'vendor-ui';
            }
            if (id.includes('chart.js')) {
              return 'vendor-charts';
            }
          }
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
