import { NextResponse } from 'next/server';

export function getCorsContext(request) {
  const requestOrigin = new URL(request.url).origin;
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

export function optionsResponse(request) {
  const cors = getCorsContext(request);

  if (!cors.isAllowed) {
    return NextResponse.json(
      { error: 'CORS policy blocked this request.' },
      { status: 403, headers: cors.headers }
    );
  }

  return new NextResponse(null, { status: 204, headers: cors.headers });
}

export function jsonResponse(request, payload, status = 200) {
  const cors = getCorsContext(request);

  if (!cors.isAllowed) {
    return NextResponse.json(
      { error: 'CORS policy blocked this request.' },
      { status: 403, headers: cors.headers }
    );
  }

  return NextResponse.json(payload, {
    status,
    headers: cors.headers
  });
}

export function unauthorizedResponse(request, message = 'Unauthorized') {
  return jsonResponse(request, { error: message }, 401);
}

export function forbiddenResponse(request, message = 'Forbidden') {
  return jsonResponse(request, { error: message }, 403);
}

export function badRequestResponse(request, message = 'Invalid request') {
  return jsonResponse(request, { error: message }, 400);
}
