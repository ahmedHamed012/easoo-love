import { readLocalFile, USE_BLOB } from '@/lib/storage';

// Serves locally-stored uploads (dev only). On Vercel, files come straight from Blob.
export async function GET(_req, { params }) {
  if (USE_BLOB) return new Response('Not found', { status: 404 });
  const { name } = await params;
  try {
    const buf = await readLocalFile(name);
    const type = name.endsWith('.png') ? 'image/png' : name.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
    return new Response(buf, { headers: { 'Content-Type': type, 'Cache-Control': 'no-store' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
