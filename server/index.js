import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { extractWithRules } from './brain/rules.js';
import { extractWithLLM } from './brain/llm.js';
import { generateComplaint } from './brain/complaint.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = Number(process.env.PORT) || 8080;

// Ephemeral HMAC secret generated randomly on startup (zero config required)
const STAMP_SECRET = crypto.randomBytes(32);

function signStamp(hash, serverTime) {
  return crypto
    .createHmac('sha256', STAMP_SECRET)
    .update(`${hash}|${serverTime}`)
    .digest('hex');
}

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

app.post('/api/complaint', async (req, res) => {
  const { entries = [], platform = 'Swiggy' } = req.body || {};
  const result = await generateComplaint({ entries, platform });
  res.json(result);
});

app.post('/api/stamp', (req, res) => {
  const hash = typeof req.body?.hash === 'string' ? req.body.hash.trim() : '';
  if (!hash) {
    return res.status(400).json({ error: 'Missing hash' });
  }
  const serverTime = new Date().toISOString();
  const signature = signStamp(hash, serverTime);
  return res.json({ hash, serverTime, signature });
});

app.post('/api/stamp/verify', (req, res) => {
  const { hash, serverTime, signature } = req.body || {};
  if (
    typeof hash !== 'string' ||
    typeof serverTime !== 'string' ||
    typeof signature !== 'string' ||
    !hash ||
    !serverTime ||
    !signature
  ) {
    return res.status(400).json({ valid: false, error: 'Missing stamp fields' });
  }

  const expected = signStamp(hash, serverTime);
  const actualBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const valid =
    actualBuf.length === expectedBuf.length &&
    crypto.timingSafeEqual(actualBuf, expectedBuf);

  return res.json({ valid, hash, serverTime });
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
