import { NextRequest, NextResponse } from 'next/server';

async function expectedToken(secret: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, enc.encode('reelforge-session-v1'));
  return Array.from(new Uint8Array(signature)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function middleware(request: NextRequest) {
  const secret = process.env.REELFORGE_ACCESS_SECRET;
  if (!secret) return NextResponse.json({ error: 'Server access secret is not configured.' }, { status: 503 });
  const cookie = request.cookies.get('reelforge_session')?.value;
  const expected = await expectedToken(secret);
  if (cookie && cookie === expected) return NextResponse.next();
  if (request.nextUrl.pathname.startsWith('/api/')) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const url = request.nextUrl.clone();
  url.pathname = '/login';
  url.searchParams.set('next', request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|login|api/auth/login).*)'] };
