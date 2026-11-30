import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

// On Vercel (BLOB_READ_WRITE_TOKEN present) everything lives in Vercel Blob.
// Locally (no token) files are kept in ./.data so you can test without any setup.
export const USE_BLOB = !!process.env.BLOB_READ_WRITE_TOKEN;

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

export async function getConfig() {
  if (USE_BLOB) {
    const { list } = await import('@vercel/blob');
    const { blobs } = await list({ prefix: 'config.json' });
    const b = blobs.find((x) => x.pathname === 'config.json');
    if (!b) return { ...DEFAULTS };
    const res = await fetch(`${b.url}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return { ...DEFAULTS };
    return { ...DEFAULTS, ...(await res.json()) };
  }
  try {
    return { ...DEFAULTS, ...JSON.parse(await fs.readFile(CONFIG_FILE, 'utf8')) };
  } catch {
    return { ...DEFAULTS };
  }
}

export async function saveConfig(cfg) {
  const body = JSON.stringify(cfg, null, 2);
  if (USE_BLOB) {
    const { put } = await import('@vercel/blob');
    await put('config.json', body, {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
      cacheControlMaxAge: 60,
    });
    return;
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(CONFIG_FILE, body);
}

// Saves an image and returns { id, url }
export async function savePhoto(buffer, contentType = 'image/jpeg') {
  const id = crypto.randomBytes(6).toString('hex');
  const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
  if (USE_BLOB) {
    const { put } = await import('@vercel/blob');
    const blob = await put(`photos/${id}.${ext}`, buffer, {
      access: 'public',
      addRandomSuffix: false,
      contentType,
    });
    return { id, url: blob.url };
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${id}.${ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), buffer);
  return { id, url: `/api/files/${name}` };
}

export async function deletePhotoFile(url) {
  try {
    if (USE_BLOB) {
      const { del } = await import('@vercel/blob');
      await del(url);
    } else {
      const name = path.basename(url);
      await fs.unlink(path.join(UPLOAD_DIR, name));
    }
  } catch {
    /* already gone */
  }
}

export async function readLocalFile(name) {
  const safe = path.basename(name);
  return fs.readFile(path.join(UPLOAD_DIR, safe));
}
