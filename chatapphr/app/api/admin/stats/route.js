import { connectDB } from '@/lib/mongodb';
import HrUser from '@/models/HrUser';
import Message from '@/models/Message';
import { getSessionFromRequest } from '@/lib/auth';
import {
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

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [activeHrUsers, totalMessagesToday] = await Promise.all([
    HrUser.countDocuments({}),
    Message.countDocuments({ timestamp: { $gte: startOfToday } })
  ]);

  return jsonResponse(request, {
    activeHrUsers,
    totalMessagesToday
  });
}
