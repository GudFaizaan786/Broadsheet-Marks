import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const isProd = process.env.NODE_ENV === 'production';

const ALLOWED_CATEGORIES = ['Reading', 'Design', 'Tools', 'Culture'] as const;

interface AuthenticatedUser {
  uid: string;
  email: string;
  displayName: string;
}

interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUser;
}

function getFirebaseApiKey(): string {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw);
    return typeof parsed.apiKey === 'string' ? parsed.apiKey : '';
  } catch {
    return '';
  }
}

const FIREBASE_API_KEY = getFirebaseApiKey();

async function verifyIdToken(idToken: string): Promise<AuthenticatedUser | null> {
  if (!FIREBASE_API_KEY || !idToken) return null;
  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!response.ok) return null;
    const data = await response.json();
    const user = Array.isArray(data?.users) ? data.users[0] : null;
    if (!user || typeof user.localId !== 'string') return null;
    return {
      uid: user.localId,
      email: typeof user.email === 'string' ? user.email : '',
      displayName: typeof user.displayName === 'string' ? user.displayName : '',
    };
  } catch {
    return null;
  }
}

async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
  }
  const token = header.slice('Bearer '.length).trim();
  const user = await verifyIdToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
  req.authUser = user;
  return next();
}

function normalizeHttpUrl(raw: string): { valid: boolean; url: string; domain: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, url: '', domain: '' };
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, url: '', domain: '' };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return { valid: false, url: '', domain: '' };
    }
    const domain = parsed.hostname.replace(/^www\./i, '');
    return { valid: true, url: parsed.toString(), domain };
  } catch {
    return { valid: false, url: '', domain: '' };
  }
}

function sanitizeSvgPath(d: unknown): string | null {
  if (typeof d !== 'string') return null;
  const cleaned = d.trim();
  if (!cleaned || cleaned.length > 1500) return null;
  if (!/^[MmLlHhVvCcSsQqTtAaZz0-9.,\s+\-]+$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, Math.round(val * 100) / 100));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.post('/api/bookmarks/sketch', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const { url, title, note, category, variationHint } = req.body ?? {};
      const normalized = normalizeHttpUrl(typeof url === 'string' ? url : '');
      if (!normalized.valid) {
        return res.status(400).json({
          error: 'Please enter a valid website URL (for example, https://example.com).',
        });
      }

      const userTitle = typeof title === 'string' ? title.trim().slice(0, 80) : '';
      const userNote = typeof note === 'string' ? note.trim().slice(0, 180) : '';
      const userCategory = ALLOWED_CATEGORIES.includes(category) ? category : null;
      const variation = typeof variationHint === 'string' ? variationHint.trim().slice(0, 100) : '';

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = [
        `Target website URL: ${normalized.url}`,
        `Domain: ${normalized.domain}`,
        userTitle ? `User provided title: ${userTitle}` : 'User did not provide a title — infer a concise, recognizable site name (2–4 words).',
        userNote ? `User note: ${userNote}` : 'User did not provide a note — write one concise, helpful editorial sentence (max 18 words) describing what this site is for.',
        userCategory ? `Selected category: ${userCategory}` : 'Pick the single best category from Reading, Design, Tools, Culture.',
        variation ? `Sketch variation request: ${variation}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `You are an editorial spot-illustrator for a minimalist brown-paper broadsheet bookmark archive.
Your job is to create a charming, expressive BLACK-AND-WHITE OUTLINED INK SKETCH DOODLE of a character tailored to the bookmarked website, rendered as clean vector primitives inside a 240x240 SVG viewBox.

Artistic guidelines for the character sketch:
1. Subject: Draw an endearing, whimsical character (like a tiny quirky animal—cat, fox, owl, frog, rabbit, hedgehog, bear, penguin, otter, badger, duck—or a cozy doodle character with glasses/hat/scarf) interacting with a recognizable prop related to the website's purpose (e.g., holding a newspaper, paintbrush, magnifying glass, headphones, wrench, teacup, camera, compass, book, globe, vinyl record, coding laptop).
2. Composition: Center the character cleanly inside x: 35..205, y: 35..205 of the 240x240 canvas. Leave breathable margins around the character.
3. Linework style: Pure black ink outlines (fill: "none" on main body, clothes, props; strokeWidth between 2.2 and 3.4 for main silhouette, 1.4 to 2.0 for inner details, whiskers, collar, stitching, hatching lines). Use fill: "ink" ONLY for tiny pupils/eyes, nose tip, or small ink bottle details.
4. Expressiveness: Include 16 to 34 well-crafted paths using smooth cubic/quadratic curves (C, Q) and natural proportions (head, ears/hat, expressive eyes, smile/beak, torso/sweater, arms holding prop, feet/tail, and 2-4 tiny ambient sketch marks like stars, music notes, or steam lines).
5. Ensure closed or cleanly joined outlines so the character is immediately recognizable as a delightful hand-drawn newspaper ink doodle!`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: 'Concise site title (2-4 words). Keep user title if provided.',
              },
              note: {
                type: Type.STRING,
                description: 'One concise editorial sentence (max 18 words). Keep user note if provided.',
              },
              category: {
                type: Type.STRING,
                description: 'One of: Reading, Design, Tools, Culture.',
              },
              characterLabel: {
                type: Type.STRING,
                description: 'Short description of the sketched character and prop (e.g., "Fox holding a tiny wrench").',
              },
              paths: {
                type: Type.ARRAY,
                description: '16 to 34 SVG path primitives forming the outlined ink doodle character inside 240x240 viewBox.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    d: {
                      type: Type.STRING,
                      description: 'Valid SVG path d attribute within 0..240 coordinate space.',
                    },
                    strokeWidth: {
                      type: Type.NUMBER,
                      description: 'Stroke width from 1.2 to 3.6.',
                    },
                    fill: {
                      type: Type.STRING,
                      description: 'Either "none" (default outline) or "ink" (only for tiny solid ink accents like nose or inkwell).',
                    },
                  },
                  required: ['d'],
                },
              },
              circles: {
                type: Type.ARRAY,
                description: 'Optional SVG circles for eyes, glasses lenses, buttons, or bubbles inside 240x240 viewBox.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    cx: { type: Type.NUMBER },
                    cy: { type: Type.NUMBER },
                    r: { type: Type.NUMBER },
                    strokeWidth: { type: Type.NUMBER },
                    fill: {
                      type: Type.STRING,
                      description: 'Either "none" or "ink".',
                    },
                  },
                  required: ['cx', 'cy', 'r'],
                },
              },
            },
            required: ['title', 'note', 'category', 'characterLabel', 'paths', 'circles'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
      }

      const parsed = JSON.parse(rawText);

      const safePaths = Array.isArray(parsed.paths)
        ? parsed.paths
            .map((p: { d?: unknown; strokeWidth?: unknown; fill?: unknown }) => {
              const safeD = sanitizeSvgPath(p?.d);
              if (!safeD) return null;
              return {
                d: safeD,
                strokeWidth: clampNumber(p?.strokeWidth, 1.0, 4.5, 2.4),
                fill: p?.fill === 'ink' ? ('ink' as const) : ('none' as const),
              };
            })
            .filter(Boolean)
            .slice(0, 45)
        : [];

      const safeCircles = Array.isArray(parsed.circles)
        ? parsed.circles
            .map((c: { cx?: unknown; cy?: unknown; r?: unknown; strokeWidth?: unknown; fill?: unknown }) => ({
              cx: clampNumber(c?.cx, 5, 235, 120),
              cy: clampNumber(c?.cy, 5, 235, 120),
              r: clampNumber(c?.r, 1, 90, 5),
              strokeWidth: clampNumber(c?.strokeWidth, 1.0, 4.0, 2.0),
              fill: c?.fill === 'ink' ? ('ink' as const) : ('none' as const),
            }))
            .slice(0, 24)
        : [];

      if (safePaths.length === 0 && safeCircles.length === 0) {
        return res.status(502).json({ error: 'Could not form a valid character sketch. Please try again.' });
      }

      const resolvedCategory = userCategory ?? (ALLOWED_CATEGORIES.includes(parsed.category) ? parsed.category : 'Reading');

      return res.json({
        url: normalized.url,
        domain: normalized.domain,
        title: userTitle || (typeof parsed.title === 'string' && parsed.title.trim()) || normalized.domain,
        note: userNote || (typeof parsed.note === 'string' && parsed.note.trim()) || `Saved dispatch from ${normalized.domain}.`,
        category: resolvedCategory,
        sketch: {
          characterLabel:
            typeof parsed.characterLabel === 'string' && parsed.characterLabel.trim()
              ? parsed.characterLabel.trim().slice(0, 100)
              : `Ink character sketch for ${normalized.domain}`,
          paths: safePaths,
          circles: safeCircles,
        },
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unexpected server error while generating character sketch.';
      const status =
        message.includes('API_KEY_INVALID') || message.includes('400')
          ? 400
          : message.includes('PERMISSION_DENIED') || message.includes('403')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED') || message.includes('429')
          ? 429
          : 500;
      return res.status(status).json({ error: message });
    }
  });

  if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
