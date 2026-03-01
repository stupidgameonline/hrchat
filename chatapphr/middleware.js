import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { SESSION_COOKIE_NAME } from '@/lib/constants';

const PUBLIC_ROUTES = new Set(['/login']);
const PUBLIC_API_ROUTES = new Set(['/api/auth/login', '/api/auth/agree', '/api/auth/logout']);

function buildCorsHeaders(request) {
  const requestOrigin = request.nextUrl.origin;
  const configuredOrigin = process.env.APP_ORIGIN;
  const allowedOrigin = configuredOrigin || requestOrigin;
  const origin = request.headers.get('origin');
  const isAllowed = !origin || origin === allowedOrigin || origin === requestOrigin;

  return {
    isAllowed,
    headers: {
      'Access-Control-Allow-Origin': isAllowed ? origin || allowedOrigin : allowedOrigin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    }
  };
}

async function verifySession(request) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!token || !process.env.JWT_SECRET) {
    return null;
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);
    return payload;
  } catch {
    return null;
  }
}

function redirectByRole(request, role) {
  const url = request.nextUrl.clone();
  if (role === 'admin') {
    url.pathname = '/admin';
  } else if (role === 'chanakya') {
    url.pathname = '/chanakya';
  } else {
    url.pathname = '/chat';
  }
  return NextResponse.redirect(url);
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith('/api');

  if (isApi) {
    const cors = buildCorsHeaders(request);

    if (request.method === 'OPTIONS') {
      return new NextResponse(null, {
        status: cors.isAllowed ? 204 : 403,
        headers: cors.headers
      });
    }

    if (!cors.isAllowed) {
      return NextResponse.json(
        { error: 'CORS policy blocked this request.' },
        { status: 403, headers: cors.headers }
      );
    }

    if (PUBLIC_API_ROUTES.has(pathname)) {
      const response = NextResponse.next();
      Object.entries(cors.headers).forEach(([key, value]) => response.headers.set(key, value));
      return response;
    }

    const session = await verifySession(request);

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: cors.headers });
    }

    if (pathname.startsWith('/api/hr') || pathname.startsWith('/api/admin')) {
      if (session.role !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: cors.headers });
      }
    }

    if (pathname.startsWith('/api/messages') && session.role !== 'hr') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: cors.headers });
    }

    if (pathname.startsWith('/api/chanakya') && session.role !== 'chanakya') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: cors.headers });
    }

    const response = NextResponse.next();
    Object.entries(cors.headers).forEach(([key, value]) => response.headers.set(key, value));
    return response;
  }

  if (PUBLIC_ROUTES.has(pathname)) {
    const session = await verifySession(request);

    if (session?.role === 'admin' || session?.role === 'hr' || session?.role === 'chanakya') {
      return redirectByRole(request, session.role);
    }

    return NextResponse.next();
  }

  if (pathname === '/') {
    const session = await verifySession(request);

    if (!session) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      return NextResponse.redirect(loginUrl);
    }

    return redirectByRole(request, session.role);
  }

  if (pathname.startsWith('/admin')) {
    const session = await verifySession(request);

    if (!session) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      return NextResponse.redirect(loginUrl);
    }

    if (session.role !== 'admin') {
      return redirectByRole(request, session.role);
    }

    return NextResponse.next();
  }

  if (pathname.startsWith('/chat')) {
    const session = await verifySession(request);

    if (!session) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      return NextResponse.redirect(loginUrl);
    }

    if (session.role !== 'hr') {
      return redirectByRole(request, session.role);
    }

    return NextResponse.next();
  }

  if (pathname.startsWith('/chanakya')) {
    const session = await verifySession(request);

    if (!session) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      return NextResponse.redirect(loginUrl);
    }

    if (session.role !== 'chanakya') {
      return redirectByRole(request, session.role);
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/login', '/admin/:path*', '/chat/:path*', '/chanakya/:path*', '/api/:path*']
};
