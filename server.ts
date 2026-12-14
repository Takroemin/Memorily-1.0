import 'dotenv/config';
import express from 'express';
import path from 'path';
import os from 'os';
import fs from 'fs/promises';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const transcribeAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '60mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/transcribe', async (req, res) => {
    try {
      const { audioBase64, mimeType, questionPrompt } = req.body ?? {};

      if (!audioBase64 || typeof audioBase64 !== 'string') {
        res.status(400).json({ error: 'Missing audioBase64 payload.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY is not configured in environment secrets.' });
        return;
      }

      const cleanMime = typeof mimeType === 'string' && mimeType.startsWith('audio/')
        ? mimeType.split(';')[0]
        : 'audio/webm';

      const audioPart = {
        inlineData: {
          mimeType: cleanMime,
          data: audioBase64,
        },
      };

      const contextHint = typeof questionPrompt === 'string' && questionPrompt.trim()
        ? ` De verteller beantwoordt de levensvraag: "${questionPrompt.trim()}".`
        : '';

      const response = await transcribeAi.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            audioPart,
            {
              text: `Transcribeer deze persoonlijke familie-audio-opname getrouw in de gesproken taal (Nederlands indien Nederlands gesproken) naar natuurlijke, goed leesbare alinea's met correcte interpunctie. Behoud de warme stem en formuleringen van de verteller zonder woorden te verzinnen.${contextHint}`,
            },
          ],
        },
      });

      const transcript = (response.text ?? '').trim();
      res.json({ transcript });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Transcription failed.';
      console.error('Transcription error:', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/export-mp4', async (req, res) => {
    const { audioBase64, coverJpegBase64 } = req.body ?? {};
    if (
      !audioBase64 ||
      typeof audioBase64 !== 'string' ||
      !coverJpegBase64 ||
      typeof coverJpegBase64 !== 'string'
    ) {
      res.status(400).json({ error: 'Ongeldige invoer voor MP4-luisterboek.' });
      return;
    }

    let tmpDir = '';
    try {
      tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'mamas-stem-mp4-'));
      const audioPath = path.join(tmpDir, 'audio.mp3');
      const coverPath = path.join(tmpDir, 'cover.jpg');
      const outputPath = path.join(tmpDir, 'luisterboek.mp4');

      const cleanAudio = audioBase64.replace(/^data:[^;]+;base64,/, '');
      const cleanCover = coverJpegBase64.replace(/^data:[^;]+;base64,/, '');

      await Promise.all([
        fs.writeFile(audioPath, Buffer.from(cleanAudio, 'base64')),
        fs.writeFile(coverPath, Buffer.from(cleanCover, 'base64')),
      ]);

      await execFileAsync(
        'ffmpeg',
        [
          '-y',
          '-loop',
          '1',
          '-framerate',
          '1',
          '-i',
          coverPath,
          '-i',
          audioPath,
          '-c:v',
          'libx264',
          '-tune',
          'stillimage',
          '-preset',
          'ultrafast',
          '-pix_fmt',
          'yuv420p',
          '-vf',
          'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2',
          '-c:a',
          'aac',
          '-b:a',
          '128k',
          '-ar',
          '44100',
          '-movflags',
          '+faststart',
          '-shortest',
          outputPath,
        ],
        { timeout: 120_000, maxBuffer: 1024 * 1024 * 10 },
      );

      const mp4Buffer = await fs.readFile(outputPath);
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Length', String(mp4Buffer.length));
      res.send(mp4Buffer);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'MP4-codering mislukt.';
      console.error('MP4 export error:', msg);
      res.status(501).json({ error: msg });
    } finally {
      if (tmpDir) {
        await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
      }
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    // When HMR is disabled (default in AI Studio / Cloud Run), Vite 8 still injects
    // /@vite/client with a WebSocket connection attempt to :24678, which fails
    // with "WebSocket closed without opened.". Keep all CSS/HMR runtime exports
    // intact while disabling the WebSocket transport connection.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patchedCode = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket connection disabled */',
          )
          .replace(
            /else throw new SendBeforeConnectError\((?:"|')send was called before connect(?:"|')\);?/g,
            'else return;',
          )
          .replace(
            /else throw new SendBeforeConnectError\((?:"|')invoke was called before connect(?:"|')\);?/g,
            'else return;',
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patchedCode);
      } catch (err) {
        next(err);
      }
    });

    app.use(express.static(path.resolve(__dirname, 'public')));
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mom's Voice server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
