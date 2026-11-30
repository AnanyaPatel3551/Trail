import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { extractWithRules } from './brain/rules.js';
import { extractWithLLM } from './brain/llm.js';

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

app.post('/api/extract', async (req, res) => {
  const { text = '', stop = null } = req.body || {};
  const hasAnthropicKey = Boolean(process.env.ANTHROPIC_API_KEY?.trim());

  const result = hasAnthropicKey
    ? await extractWithLLM(text, stop)
    : extractWithRules(text, stop);

  res.json(result);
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
