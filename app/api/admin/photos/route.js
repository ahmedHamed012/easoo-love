import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { getConfig, saveConfig, savePhoto, deletePhotoFile } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const form = await req.formData();
  const file = form.get('file');
  if (!file || typeof file === 'string') return NextResponse.json({ error: 'No file' }, { status: 400 });
  if (!file.type.startsWith('image/')) return NextResponse.json({ error: 'Images only' }, { status: 400 });
  if (file.size > 4 * 1024 * 1024) return NextResponse.json({ error: 'File too large (4MB max)' }, { status: 413 });

  try {
    const saved = await savePhoto(Buffer.from(await file.arrayBuffer()), file.type);
    const cfg = await getConfig();
    cfg.photos.push(saved);
    await saveConfig(cfg);
    return NextResponse.json(saved);
  } catch (e) {
    console.error('upload failed', e);
    return NextResponse.json({ error: `Upload failed: ${e.message}` }, { status: 500 });
  }
}

export async function DELETE(req) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await req.json().catch(() => ({}));
  const cfg = await getConfig();
  const photo = cfg.photos.find((p) => p.id === id);
  if (!photo) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  cfg.photos = cfg.photos.filter((p) => p.id !== id);
  if (cfg.profileUrl === photo.url) cfg.profileUrl = '';
  await saveConfig(cfg);
  await deletePhotoFile(photo.url);
  return NextResponse.json({ ok: true });
}
