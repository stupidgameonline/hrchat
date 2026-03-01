import { connectDB } from '@/lib/mongodb';
import Message from '@/models/Message';
import HrUser from '@/models/HrUser';
import { getSessionFromRequest } from '@/lib/auth';
import { sanitizeUserId, isValidUserId } from '@/lib/sanitize';
import {
  badRequestResponse,
  forbiddenResponse,
  jsonResponse,
  optionsResponse,
  unauthorizedResponse
} from '@/lib/api';

export function OPTIONS(request) {
  return optionsResponse(request);
}

export async function GET(request) {
  const session = await getSessionFromRequest(request);

  if (!session) {
    return unauthorizedResponse(request);
  }

  if (session.role !== 'admin') {
    return forbiddenResponse(request);
  }

  const hrUserId = sanitizeUserId(new URL(request.url).searchParams.get('hrUserId') || '');

  if (!hrUserId || !isValidUserId(hrUserId)) {
    return badRequestResponse(request, 'A valid hrUserId query parameter is required.');
  }

  await connectDB();

  const hrUser = await HrUser.findOne({ userId: hrUserId }, { passwordHash: 0 }).lean();

  if (!hrUser) {
    return jsonResponse(request, { error: 'HR user not found.' }, 404);
  }

  const messages = await Message.find({ hrUserId })
    .sort({ timestamp: 1 })
    .lean();

  return jsonResponse(request, {
    hrUser,
    messages
  });
}
