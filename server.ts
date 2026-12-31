import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { handleApiRequest } from './server/apiCore';
import { UPLOADS_DIR } from './server/storage';

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '4mb' }));

  // Serve uploaded dish photos safely with strict confinement check
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const filename = path.basename(req.params.filename || '');
    if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(filename)) {
      res.status(404).end();
      return;
    }
    const baseDir = path.resolve(UPLOADS_DIR);
    const resolvedPath = path.resolve(baseDir, filename);
    if (!resolvedPath.startsWith(baseDir + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).end();
      return;
    }
    const ext = path.extname(filename);
    const contentType =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolvedPath);
  });

  // Delegate all /api/* requests to the shared API handler
  app.all('/api/*', async (req: Request, res: Response) => {
    try {
      const result = await handleApiRequest({
        method: req.method,
        pathname: req.path,
        authorization: req.headers.authorization,
        clientIp: req.ip || 'unknown',
        body: req.body,
      });
      res.status(result.status).json(result.body);
    } catch (err) {
      console.error('API error:', err);
      res.status(500).json({ error: 'Unexpected server error. Please try again.' });
    }
  });

  if (!IS_PRODUCTION) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Timi's Kitchen server listening on http://localhost:${PORT}`);
  });
}

void startServer();
