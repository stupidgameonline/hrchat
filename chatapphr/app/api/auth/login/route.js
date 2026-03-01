import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/mongodb';
import HrUser from '@/models/HrUser';
import {
  signSessionToken,
  signAgreementToken,
  sessionCookieConfig
} from '@/lib/auth';
import {
  sanitizeUserId,
  sanitizePassword,
  isValidUserId
} from '@/lib/sanitize';
import {
  ADMIN_FALLBACK_ID,
  ADMIN_FALLBACK_PASSWORD,
  CHANAKYA_BOT_FALLBACK_ID,
  CHANAKYA_BOT_FALLBACK_PASSWORD,
  SESSION_COOKIE_NAME
} from '@/lib/constants';
import {
  badRequestResponse,
  jsonResponse,
  optionsResponse
} from '@/lib/api';

export function OPTIONS(request) {
  return optionsResponse(request);
}

function normalizeCredential(value) {
  const str = String(value ?? '').trim();
  const unquoted =
    (str.startsWith('"') && str.endsWith('"')) ||
    (str.startsWith("'") && str.endsWith("'"))
      ? str.slice(1, -1)
      : str;

  return unquoted.trim();
}

export async function POST(request) {
  try {
    const body = await request.json();
    const userId = sanitizeUserId(body?.userId);
    const password = sanitizePassword(body?.password);

    if (!userId || !password || !isValidUserId(userId)) {
      return badRequestResponse(request, 'Invalid credentials format.');
    }

    const adminId = normalizeCredential(process.env.ADMIN_ID || ADMIN_FALLBACK_ID);
    const adminPassword = normalizeCredential(
      process.env.ADMIN_PASSWORD || ADMIN_FALLBACK_PASSWORD
    );
    const chanakyaBotId = normalizeCredential(
      process.env.CHANAKYA_BOT_ID || CHANAKYA_BOT_FALLBACK_ID
    );
    const chanakyaBotPassword = normalizeCredential(
      process.env.CHANAKYA_BOT_PASSWORD || CHANAKYA_BOT_FALLBACK_PASSWORD
    );
    const loginPassword = password.trim();

    if (userId === adminId && loginPassword === adminPassword) {
      const token = await signSessionToken({
        role: 'admin',
        userId: adminId
      });

      const response = jsonResponse(request, {
        success: true,
        role: 'admin'
      });

      response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieConfig());
      return response;
    }

    if (userId === chanakyaBotId && loginPassword === chanakyaBotPassword) {
      const token = await signSessionToken({
        role: 'chanakya',
        userId: chanakyaBotId,
        name: '__Chanakya__'
      });

      const response = jsonResponse(request, {
        success: true,
        role: 'chanakya'
      });

      response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieConfig());
      return response;
    }

    await connectDB();

    const hrUser = await HrUser.findOne({ userId }).lean();

    if (!hrUser) {
      return jsonResponse(request, { error: 'Invalid credentials.' }, 401);
    }

    const passwordOk = await bcrypt.compare(password, hrUser.passwordHash);

    if (!passwordOk) {
      return jsonResponse(request, { error: 'Invalid credentials.' }, 401);
    }

    if (!hrUser.agreedToTerms) {
      const agreementToken = await signAgreementToken(hrUser.userId);

      return jsonResponse(request, {
        success: true,
        role: 'hr',
        requiresTermsAgreement: true,
        agreementToken,
        hrName: hrUser.name
      });
    }

    const token = await signSessionToken({
      role: 'hr',
      hrId: hrUser.userId,
      name: hrUser.name
    });

    const response = jsonResponse(request, {
      success: true,
      role: 'hr',
      hrName: hrUser.name
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieConfig());
    return response;
  } catch (error) {
    console.error('Login error:', error);
    return jsonResponse(request, { error: 'Login failed. Please try again.' }, 500);
  }
}
