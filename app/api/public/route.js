import { NextResponse } from 'next/server';
import { getConfig } from '@/lib/storage';

export const dynamic = 'force-dynamic';

// Only non-secret info needed for the lock screen.
export async function GET() {
  const c = await getConfig();
  return NextResponse.json({
    title: c.title,
    hint: c.hint,
    profileUrl: c.profileUrl || c.photos[0]?.url || '',
    codeLength: String(c.passcode).length,
  });
}
