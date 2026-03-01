import { connectDB } from '@/lib/mongodb';
import HrUser from '@/models/HrUser';
import Message, { computeExpiryFromTimestamp } from '@/models/Message';
import { getSessionFromRequest } from '@/lib/auth';
import { sanitizeMessage, sanitizeUserId, isValidUserId } from '@/lib/sanitize';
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

  if (session.role !== 'chanakya') {
    return forbiddenResponse(request);
  }

  await connectDB();

  const hrUsers = await HrUser.find({}, { passwordHash: 0 })
    .sort({ createdAt: -1 })
    .lean();

  const hrUserId = sanitizeUserId(new URL(request.url).searchParams.get('hrUserId') || '');

  if (!hrUserId) {
    return jsonResponse(request, { hrUsers, messages: [], selectedHrUserId: '' });
  }

  if (!isValidUserId(hrUserId)) {
    return badRequestResponse(request, 'A valid hrUserId query parameter is required.');
  }

  const hrUser = hrUsers.find((user) => user.userId === hrUserId);

  if (!hrUser) {
    return jsonResponse(request, { error: 'HR user not found.' }, 404);
  }

  const messages = await Message.find({ hrUserId })
    .sort({ timestamp: 1 })
    .lean();

  return jsonResponse(request, {
    hrUsers,
    selectedHrUserId: hrUserId,
    hrUser,
    messages
  });
}

export async function POST(request) {
  const session = await getSessionFromRequest(request);

  if (!session) {
    return unauthorizedResponse(request);
  }

  if (session.role !== 'chanakya') {
    return forbiddenResponse(request);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return badRequestResponse(request, 'Invalid JSON payload.');
  }

  const hrUserId = sanitizeUserId(body?.hrUserId);
  const content = sanitizeMessage(body?.content);

  if (!isValidUserId(hrUserId)) {
    return badRequestResponse(request, 'A valid hrUserId is required.');
  }

  if (!content) {
    return badRequestResponse(request, 'Message cannot be empty.');
  }

  if (content.length > 2000) {
    return badRequestResponse(request, 'Message must not exceed 2000 characters.');
  }

  await connectDB();

  const hrUser = await HrUser.findOne({ userId: hrUserId }).lean();

  if (!hrUser) {
    return jsonResponse(request, { error: 'HR user not found.' }, 404);
  }

  const now = new Date();

  const chanakyaMessage = await Message.create({
    hrUserId,
    sender: 'chanakya',
    content,
    timestamp: now,
    expiresAt: computeExpiryFromTimestamp(now)
  });

  return jsonResponse(request, {
    success: true,
    message: chanakyaMessage
  });
}
