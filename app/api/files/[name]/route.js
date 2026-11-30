import { readPhoto } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET(_req, { params }) {
  const { name } = await params;
  const photo = await readPhoto(name);
  if (!photo) return new Response('Not found', { status: 404 });
  return new Response(photo.data, {
    headers: { 'Content-Type': photo.contentType, 'Cache-Control': 'public, max-age=31536000, immutable' },
  });
}
