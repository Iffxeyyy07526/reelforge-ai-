import { NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'node:crypto';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  try {
    const secret = process.env.REELFORGE_ACCESS_SECRET;
    if (!secret) return NextResponse.json({ error: 'Access secret is not configured.' }, { status: 503 });
    const body = await request.json();
    const supplied = typeof body.password === 'string' ? body.password : '';
    const a = Buffer.from(supplied); const b = Buffer.from(secret);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: 'Incorrect access key.' }, { status: 401 });
    const token = createHmac('sha256', secret).update('reelforge-session-v1').digest('hex');
    const response = NextResponse.json({ ok: true });
    response.cookies.set('reelforge_session', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: 43200 });
    return response;
  } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
}
