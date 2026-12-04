import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

const projectDirectory = path.dirname(fileURLToPath(import.meta.url));

function rewriteAppEntryUrl(url: string | undefined): string | undefined {
  if (!url) return url;
  const queryIndex = url.indexOf('?');
  const pathname = queryIndex >= 0 ? url.slice(0, queryIndex) : url;
  const search = queryIndex >= 0 ? url.slice(queryIndex) : '';
  if (pathname === '/app' || pathname.startsWith('/app/')) {
    return `/app.html${search}`;
  }
  return url;
}

function appEntryRewritePlugin(): Plugin {
  const applyMiddleware = (middlewares: {
    use: (
      fn: (
        req: { method?: string; url?: string },
        res: unknown,
        next: () => void,
      ) => void,
    ) => void;
  }) => {
    middlewares.use((req, _res, next) => {
      if (req.method === 'GET' || req.method === 'HEAD') {
        const rewritten = rewriteAppEntryUrl(req.url);
        if (rewritten !== req.url) {
          req.url = rewritten;
        }
      }
      next();
    });
  };

  return {
    name: 'tracemind-app-entry-rewrite',
    configureServer(server) {
      applyMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      applyMiddleware(server.middlewares);
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [appEntryRewritePlugin(), react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(projectDirectory, '.'),
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(projectDirectory, 'index.html'),
          app: path.resolve(projectDirectory, 'app.html'),
        },
      },
    },
    server: {
      proxy: {
        '/api': {
          target: process.env.VITE_BACKEND_PROXY_TARGET || 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
