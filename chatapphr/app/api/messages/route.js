import { connectDB } from '@/lib/mongodb';
import Message, { computeExpiryFromTimestamp } from '@/models/Message';
import { getSessionFromRequest } from '@/lib/auth';
import { sanitizeMessage } from '@/lib/sanitize';
import { checkRateLimit } from '@/lib/rateLimit';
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

  if (session.role !== 'hr') {
    return forbiddenResponse(request);
  }

  await connectDB();

  const messages = await Message.find({ hrUserId: session.hrId })
    .sort({ timestamp: 1 })
    .lean();

  return jsonResponse(request, {
    messages,
    hrUserId: session.hrId,
    hrName: session.name || session.hrId
  });
}

export async function POST(request) {
  const session = await getSessionFromRequest(request);

  if (!session) {
    return unauthorizedResponse(request);
  }

  if (session.role !== 'hr') {
    return forbiddenResponse(request);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return badRequestResponse(request, 'Invalid JSON payload.');
  }

  const content = sanitizeMessage(body?.content);

  if (!content) {
    return badRequestResponse(request, 'Message cannot be empty.');
  }

  if (content.length > 2000) {
    return badRequestResponse(request, 'Message must not exceed 2000 characters.');
  }

  const rate = checkRateLimit(`hr:${session.hrId}`, 30, 60 * 60 * 1000);

  if (!rate.allowed) {
    return jsonResponse(
      request,
      {
        error:
          'You have reached the message limit (30 per hour). Please wait and try again shortly.',
        retryAfter: rate.retryAfter
      },
      429
    );
  }

  await connectDB();

  const now = new Date();

  const hrMessage = await Message.create({
    hrUserId: session.hrId,
    sender: 'hr',
    content,
    timestamp: now,
    expiresAt: computeExpiryFromTimestamp(now)
  });

  return jsonResponse(request, {
    userMessage: hrMessage
  });
}
