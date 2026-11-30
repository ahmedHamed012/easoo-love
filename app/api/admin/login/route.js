import { NextResponse } from 'next/server';
import { checkPassword, setSession } from '@/lib/auth';

export async function POST(req) {
  const { password } = await req.json().catch(() => ({}));
  if (!checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  await setSession();
  return NextResponse.json({ ok: true });
}
