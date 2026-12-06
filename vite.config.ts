import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import dotenv from 'dotenv';
import fs from 'fs';
import type { IncomingMessage, ServerResponse } from 'http';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

dotenv.config({ quiet: true });

const ALLOWED_API_ROUTES = new Set(['admin', 'projects', 'sync', 'cover', 'covers']);
const MAX_LOCAL_BODY_BYTES = 64 * 1024;

function localVercelApiPlugin(): Plugin {
  const apiRootDir = path.resolve(__dirname, 'api');

  return {
    name: 'local-vercel-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const urlPath = (req.url || '').split('?')[0];
        if (!urlPath.startsWith('/api/')) {
          return next();
        }

        const rawRoute = urlPath.slice('/api/'.length);
        if (!ALLOWED_API_ROUTES.has(rawRoute)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.end(JSON.stringify({ error: 'API route not found' }));
          return;
        }

        const modulePath = `/api/${rawRoute}.ts`;
        const absFile = path.resolve(apiRootDir, `${rawRoute}.ts`);

        if (!absFile.startsWith(`${apiRootDir}${path.sep}`) || !fs.existsSync(absFile)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.end(JSON.stringify({ error: 'API route not found' }));
          return;
        }

        try {
          // Parse JSON body for POST/PUT/PATCH requests with strict 64KB cap
          let parsedBody: unknown = undefined;
          if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
            const chunks: Buffer[] = [];
            let totalBytes = 0;
            for await (const chunk of req) {
              const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
              totalBytes += buf.length;
              if (totalBytes > MAX_LOCAL_BODY_BYTES) {
                res.statusCode = 413;
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
                res.end(JSON.stringify({ error: 'Payload too large' }));
                return;
              }
              chunks.push(buf);
            }
            const raw = Buffer.concat(chunks).toString('utf8').trim();
            if (raw) {
              try {
                parsedBody = JSON.parse(raw);
              } catch {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
                res.end(JSON.stringify({ error: 'Invalid JSON request body' }));
                return;
              }
            }
          }

          const urlObj = new URL(req.url || '/', 'http://localhost:3000');
          const query: Record<string, string | string[]> = {};
          urlObj.searchParams.forEach((value, key) => {
            const existing = query[key];
            if (existing === undefined) {
              query[key] = value;
            } else if (Array.isArray(existing)) {
              existing.push(value);
            } else {
              query[key] = [existing, value];
            }
          });

          const vercelReq = Object.assign(req as IncomingMessage, {
            query,
            body: parsedBody,
            cookies: {},
          });

          const vercelRes = Object.assign(res as ServerResponse, {
            status(code: number) {
              res.statusCode = code;
              return vercelRes;
            },
            json(data: unknown) {
              if (!res.getHeader('Content-Type')) {
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
              }
              res.end(JSON.stringify(data));
              return vercelRes;
            },
            send(data: unknown) {
              if (typeof data === 'object' && data !== null && !Buffer.isBuffer(data)) {
                return vercelRes.json(data);
              }
              res.end(data ?? '');
              return vercelRes;
            },
          });

          const mod = await server.ssrLoadModule(modulePath);
          if (typeof mod.default !== 'function') {
            res.statusCode = 500;
            res.end(JSON.stringify({ error: 'Invalid API handler export' }));
            return;
          }

          await mod.default(vercelReq, vercelRes);
        } catch (err) {
          console.error(`[local-vercel-api] Error in ${modulePath}:`, err);
          if (!res.writableEnded) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: 'Internal server error' }));
          }
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      localVercelApiPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
