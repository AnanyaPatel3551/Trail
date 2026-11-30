import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = Number(process.env.PORT) || 8080;

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    keys: {
      anthropic: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
      sarvam: Boolean(process.env.SARVAM_API_KEY?.trim()),
    },
  });
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

const distDir = path.resolve(__dirname, '../web/dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Trail server listening on http://localhost:${PORT}`);
});
