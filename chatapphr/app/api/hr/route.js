import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/mongodb';
import HrUser from '@/models/HrUser';
import Message from '@/models/Message';
import { getSessionFromRequest } from '@/lib/auth';
import {
  sanitizeName,
  sanitizePassword,
  sanitizeUserId,
  isValidName,
  isValidPassword,
  isValidUserId
} from '@/lib/sanitize';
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

  await connectDB();

  const users = await HrUser.find({}, { passwordHash: 0 })
    .sort({ createdAt: -1 })
    .lean();

  return jsonResponse(request, { users });
}

export async function POST(request) {
  const session = await getSessionFromRequest(request);

  if (!session) {
    return unauthorizedResponse(request);
  }

  if (session.role !== 'admin') {
    return forbiddenResponse(request);
  }

  const body = await request.json();
  const name = sanitizeName(body?.name);
  const userId = sanitizeUserId(body?.userId);
  const password = sanitizePassword(body?.password);

  if (!isValidName(name)) {
    return badRequestResponse(request, 'Name must be between 2 and 80 characters.');
  }

  if (!isValidUserId(userId)) {
    return badRequestResponse(
      request,
      'User ID must be 3-40 chars and contain only letters, numbers, #, _, ., @ or -.'
    );
  }

  if (!isValidPassword(password)) {
    return badRequestResponse(request, 'Password must be 8-100 characters.');
  }

  await connectDB();

  const existingUser = await HrUser.findOne({ userId }).lean();

  if (existingUser) {
    return jsonResponse(request, { error: 'An HR user with this User ID already exists.' }, 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await HrUser.create({
    name,
    userId,
    passwordHash,
    agreedToTerms: false,
    agreedAt: null
  });

  return jsonResponse(request, {
    success: true,
    user: {
      _id: user._id,
      name: user.name,
      userId: user.userId,
      createdAt: user.createdAt,
      agreedToTerms: user.agreedToTerms,
      agreedAt: user.agreedAt
    }
  });
}

export async function DELETE(request) {
  const session = await getSessionFromRequest(request);

  if (!session) {
    return unauthorizedResponse(request);
  }

  if (session.role !== 'admin') {
    return forbiddenResponse(request);
  }

  const body = await request.json();
  const userId = sanitizeUserId(body?.userId);

  if (!isValidUserId(userId)) {
    return badRequestResponse(request, 'Valid User ID is required.');
  }

  await connectDB();

  const deletedUser = await HrUser.findOneAndDelete({ userId }).lean();

  if (!deletedUser) {
    return jsonResponse(request, { error: 'HR user not found.' }, 404);
  }

  await Message.deleteMany({ hrUserId: userId });

  return jsonResponse(request, {
    success: true,
    deletedUserId: userId
  });
}
