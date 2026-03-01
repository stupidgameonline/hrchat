import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME, SESSION_DURATION_SECONDS } from '@/lib/constants';

function getSecretKey() {
  if (!process.env.JWT_SECRET) {
    throw new Error('Missing JWT_SECRET in environment variables.');
  }

  return new TextEncoder().encode(process.env.JWT_SECRET);
}

export async function signSessionToken(payload) {
  const secret = getSecretKey();

  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(secret);
}

export async function signAgreementToken(hrId) {
  const secret = getSecretKey();

  return new SignJWT({ role: 'hr', hrId, purpose: 'terms_agreement' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(secret);
}

export async function verifyToken(token) {
  const secret = getSecretKey();
  const { payload } = await jwtVerify(token, secret);
  return payload;
}

export async function getSessionFromRequest(request) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  try {
    return await verifyToken(token);
  } catch {
    return null;
  }
}

export async function getSessionFromCookieStore() {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  try {
    return await verifyToken(token);
  } catch {
    return null;
  }
}

export function sessionCookieConfig() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DURATION_SECONDS
  };
}

export function clearSessionCookieConfig() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0
  };
}
