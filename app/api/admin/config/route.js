import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { getConfig, saveConfig } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const TEXT_FIELDS = ['title', 'subtitle', 'hint', 'messageTitle', 'message', 'profileUrl'];

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  return NextResponse.json(await getConfig());
}

// Updates settings and (optionally) the photo order. Never adds/removes photos.
export async function PUT(req) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const cfg = await getConfig();

  for (const f of TEXT_FIELDS) {
    if (typeof body[f] === 'string') cfg[f] = body[f].slice(0, 5000);
  }
  if (typeof body.passcode === 'string') {
    if (!/^\d{3,8}$/.test(body.passcode)) {
      return NextResponse.json({ error: 'Passcode must be 3 to 8 digits' }, { status: 400 });
    }
    cfg.passcode = body.passcode;
  }
  if (Array.isArray(body.order)) {
    const byId = new Map(cfg.photos.map((p) => [p.id, p]));
    const ordered = body.order.map((id) => byId.get(id)).filter(Boolean);
    const rest = cfg.photos.filter((p) => !body.order.includes(p.id));
    cfg.photos = [...ordered, ...rest];
  }
  await saveConfig(cfg);
  return NextResponse.json(cfg);
}
