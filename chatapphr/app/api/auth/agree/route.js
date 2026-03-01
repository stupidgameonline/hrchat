import { connectDB } from '@/lib/mongodb';
import HrUser from '@/models/HrUser';
import { verifyToken, signSessionToken, sessionCookieConfig } from '@/lib/auth';
import { SESSION_COOKIE_NAME } from '@/lib/constants';
import { badRequestResponse, jsonResponse, optionsResponse } from '@/lib/api';

export function OPTIONS(request) {
  return optionsResponse(request);
}

export async function POST(request) {
  try {
    const body = await request.json();
    const agreementToken = String(body?.agreementToken || '');

    if (!agreementToken) {
      return badRequestResponse(request, 'Agreement token is required.');
    }

    let payload;
    try {
      payload = await verifyToken(agreementToken);
    } catch {
      return jsonResponse(request, { error: 'Agreement session expired. Please log in again.' }, 401);
    }

    if (payload?.purpose !== 'terms_agreement' || payload?.role !== 'hr' || !payload?.hrId) {
      return jsonResponse(request, { error: 'Invalid agreement token.' }, 401);
    }

    await connectDB();

    const hrUser = await HrUser.findOneAndUpdate(
      { userId: payload.hrId },
      { agreedToTerms: true, agreedAt: new Date() },
      { new: true }
    ).lean();

    if (!hrUser) {
      return jsonResponse(request, { error: 'HR user not found.' }, 404);
    }

    const sessionToken = await signSessionToken({
      role: 'hr',
      hrId: hrUser.userId,
      name: hrUser.name
    });

    const response = jsonResponse(request, {
      success: true,
      role: 'hr',
      hrName: hrUser.name
    });

    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, sessionCookieConfig());
    return response;
  } catch (error) {
    console.error('Terms agreement error:', error);
    return jsonResponse(request, { error: 'Could not complete agreement.' }, 500);
  }
}
