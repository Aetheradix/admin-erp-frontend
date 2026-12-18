import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import fs from 'node:fs';

function permissionsSyncPlugin(): Plugin {
  const cacheFile = path.resolve(import.meta.dirname, '.erp_permissions.json');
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
        // SECURITY FIX: Restrict to local origin & loopback socket to mitigate CSRF/DNS rebinding attacks
        const host = req.headers.host || '';
        const remote = req.socket?.remoteAddress || '';
        const isLoopback =
          remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
        if ((!host.startsWith('localhost') && !host.startsWith('127.0.0.1')) || (remote && !isLoopback)) {
          res.statusCode = 403;
          res.setHeader('Content-Type', 'application/json');
          return res.end(JSON.stringify({ error: 'Access restricted to localhost' }));
        }

        if (req.method === 'POST') {
          const MAX_BODY_BYTES = 64 * 1024;
          let body = '';
          let aborted = false;
          req.on('data', (chunk) => {
            if (aborted) return;
            body += chunk;
            if (body.length > MAX_BODY_BYTES) {
              aborted = true;
              res.statusCode = 413;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Payload too large' }));
              req.destroy();
            }
          });
          req.on('end', () => {
            if (aborted) return;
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
  plugins: [react(), tailwindcss(), permissionsSyncPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    target: 'esnext',
    minify: 'esbuild',
    cssCodeSplit: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules[/\\](react|react-dom|react-router|react-router-dom|scheduler)[/\\]/,
              priority: 100,
            },
            {
              // antd, its rc-* internals, icons and cssinjs must live in ONE chunk:
              // they have circular imports, and splitting them breaks module
              // initialization order at runtime (blank page, `undefined.has`).
              name: 'vendor-antd',
              test: /node_modules[/\\](antd|@ant-design|@rc-component|rc-[^/\\]+|@emotion)[/\\]/,
              priority: 80,
            },
            {
              name: 'vendor-state',
              test: /node_modules[/\\](@reduxjs[/\\]toolkit|react-redux|redux|i18next|react-i18next)[/\\]/,
              priority: 70,
            },
            {
              name: 'vendor-ui',
              test: /node_modules[/\\](lucide-react|framer-motion)[/\\]/,
              priority: 60,
            },
            {
              name: 'vendor-charts',
              test: /node_modules[/\\]chart\.js[/\\]/,
              priority: 50,
            },
            {
              name: 'vendor-export',
              test: /node_modules[/\\](jspdf|jspdf-autotable|html2canvas)[/\\]/,
              priority: 40,
              maxSize: 500 * 1024,
            },
            {
              name: 'vendor-editor',
              test: /node_modules[/\\](quill|dompurify)[/\\]/,
              priority: 30,
            },
            {
              name: 'vendor-emoji',
              test: /node_modules[/\\]emoji-picker-react[/\\]/,
              priority: 20,
            },
          ],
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
