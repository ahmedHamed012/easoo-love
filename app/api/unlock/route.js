import { NextResponse } from 'next/server';
import { getConfig } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { code } = await req.json().catch(() => ({}));
  const c = await getConfig();
  if (String(code) !== String(c.passcode)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  return NextResponse.json({
    ok: true,
    title: c.title,
    subtitle: c.subtitle,
    profileUrl: c.profileUrl || c.photos[0]?.url || '',
    photos: c.photos.map((p) => p.url),
    messageTitle: c.messageTitle,
    message: c.message,
  });
}
