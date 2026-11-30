import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

// Storage backend is picked automatically:
//  - Vercel Blob   when BLOB_READ_WRITE_TOKEN is set (Vercel)
//  - Netlify Blobs when running on Netlify
//  - ./.data       otherwise (local development)
export const USE_VERCEL = !!process.env.BLOB_READ_WRITE_TOKEN;
export const USE_NETLIFY = !USE_VERCEL && !!(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT || process.env.NETLIFY_DEV);

const DATA_DIR = path.join(process.cwd(), '.data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

export const DEFAULTS = {
  title: 'Happy Birthday My Love',
  subtitle: 'Made with all my love, just for you',
  passcode: '2911',
  hint: 'The day my favourite person was born (DDMM)',
  profileUrl: '',
  messageTitle: 'Just For You',
  message:
    "Happy Birthday, my love 💗\n\nYou are the most beautiful part of my life, and I'm so lucky to have you. Every day with you feels like a gift.\n\nI can't wait to celebrate this and every birthday to come, by your side.\n\nForever yours.",
  photos: [],
};

async function store() {
  const { getStore } = await import('@netlify/blobs');
  return getStore({ name: 'birthday', consistency: 'strong' });
}

export async function getConfig() {
  if (USE_VERCEL) {
    const { list } = await import('@vercel/blob');
    const { blobs } = await list({ prefix: 'config.json' });
    const b = blobs.find((x) => x.pathname === 'config.json');
    if (!b) return { ...DEFAULTS };
    const res = await fetch(`${b.url}?t=${Date.now()}`, { cache: 'no-store' });
    return res.ok ? { ...DEFAULTS, ...(await res.json()) } : { ...DEFAULTS };
  }
  if (USE_NETLIFY) {
    const st = await store();
    // get() hangs on missing keys, so check existence first.
    if (!(await st.getMetadata('config'))) return { ...DEFAULTS };
    const saved = await st.get('config', { type: 'json' });
    return { ...DEFAULTS, ...(saved || {}) };
  }
  try {
    return { ...DEFAULTS, ...JSON.parse(await fs.readFile(CONFIG_FILE, 'utf8')) };
  } catch {
    return { ...DEFAULTS };
  }
}

export async function saveConfig(cfg) {
  if (USE_VERCEL) {
    const { put } = await import('@vercel/blob');
    await put('config.json', JSON.stringify(cfg, null, 2), {
      access: 'public', addRandomSuffix: false, allowOverwrite: true,
      contentType: 'application/json', cacheControlMaxAge: 60,
    });
    return;
  }
  if (USE_NETLIFY) {
    await (await store()).setJSON('config', cfg);
    return;
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(CONFIG_FILE, JSON.stringify(cfg, null, 2));
}

// Saves an image and returns { id, url }
export async function savePhoto(buffer, contentType = 'image/jpeg') {
  const id = crypto.randomBytes(6).toString('hex');
  const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
  const name = `${id}.${ext}`;
  if (USE_VERCEL) {
    const { put } = await import('@vercel/blob');
    const blob = await put(`photos/${name}`, buffer, { access: 'public', addRandomSuffix: false, contentType });
    return { id, url: blob.url };
  }
  if (USE_NETLIFY) {
    const ab = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
    await (await store()).set(`photos/${name}`, ab, { metadata: { contentType } });
  } else {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, name), buffer);
  }
  return { id, url: `/api/files/${name}` };
}

export async function deletePhotoFile(url) {
  if (USE_VERCEL) {
    try {
      const { del } = await import('@vercel/blob');
      await del(url);
    } catch {
      /* already gone */
    }
    return;
  }
  const name = path.basename(url);
  try {
    if (USE_NETLIFY) await (await store()).delete(`photos/${name}`);
    else await fs.unlink(path.join(UPLOAD_DIR, name));
  } catch {
    /* already gone */
  }
}

// Returns { data: ArrayBuffer|Buffer, contentType } or null
export async function readPhoto(name) {
  const safe = path.basename(name);
  if (USE_NETLIFY) {
    const st = await store();
    if (!(await st.getMetadata(`photos/${safe}`))) return null;
    const r = await st.getWithMetadata(`photos/${safe}`, { type: 'arrayBuffer' });
    if (!r) return null;
    return { data: r.data, contentType: r.metadata?.contentType || 'image/jpeg' };
  }
  try {
    const data = await fs.readFile(path.join(UPLOAD_DIR, safe));
    const contentType = safe.endsWith('.png') ? 'image/png' : safe.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
    return { data, contentType };
  } catch {
    return null;
  }
}
