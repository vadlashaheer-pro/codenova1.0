import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleFounderSession, handleFounderVerify } from './api/_lib/founder.mjs';
import {
  handleExecute,
  handleExecuteBatch,
  handleExecutionLanguages,
  handleSystemStatus,
} from './api/_lib/execution.mjs';
import { handleAiAssist, handleAiGenerateProject } from './api/_lib/ai.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  // Mount the exact same serverless API handlers locally and in Node.js production
  app.all('/api/founder/verify', (req, res) => {
    void handleFounderVerify(req, res);
  });
  app.all('/api/founder/session', (req, res) => {
    void handleFounderSession(req, res);
  });
  app.all('/api/system/status', (req, res) => {
    void handleSystemStatus(req, res);
  });
  app.all('/api/execution/languages', (req, res) => {
    void handleExecutionLanguages(req, res);
  });
  app.all('/api/execute', (req, res) => {
    void handleExecute(req, res);
  });
  app.all('/api/execute/batch', (req, res) => {
    void handleExecuteBatch(req, res);
  });
  app.all('/api/ai/assist', (req, res) => {
    void handleAiAssist(req, res);
  });
  app.all('/api/ai/generate-project', (req, res) => {
    void handleAiGenerateProject(req, res);
  });

  // Return clean JSON 404 for unknown /api/* routes instead of falling through to index.html
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Mount Vite Dev Middleware or Static Production Build
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CodeNova server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CodeNova server:', err);
  process.exit(1);
});
