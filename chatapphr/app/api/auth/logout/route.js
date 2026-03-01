import { clearSessionCookieConfig } from '@/lib/auth';
import { SESSION_COOKIE_NAME } from '@/lib/constants';
import { jsonResponse, optionsResponse } from '@/lib/api';

export function OPTIONS(request) {
  return optionsResponse(request);
}

export async function POST(request) {
  const response = jsonResponse(request, { success: true });
  response.cookies.set(SESSION_COOKIE_NAME, '', clearSessionCookieConfig());
  return response;
}
