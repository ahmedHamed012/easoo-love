import crypto from 'node:crypto';
import { cookies } from 'next/headers';

const COOKIE = 'admin_session';

function adminPassword() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  // Only allow a fallback during local development.
  return process.env.NODE_ENV === 'production' ? null : 'admin123';
}

function sign(pw) {
  return crypto.createHmac('sha256', pw).update('birthday-admin-session').digest('hex');
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

export function checkPassword(input) {
  const pw = adminPassword();
  return !!pw && safeEqual(input ?? '', pw);
}

export async function setSession() {
  const pw = adminPassword();
  const jar = await cookies();
  jar.set(COOKIE, sign(pw), {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function isAdmin() {
  const pw = adminPassword();
  if (!pw) return false;
  const jar = await cookies();
  const v = jar.get(COOKIE)?.value;
  return !!v && safeEqual(v, sign(pw));
}
