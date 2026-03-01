import mongoose from 'mongoose';
import { MESSAGE_TTL_DAYS } from '@/lib/constants';

function getExpiryDate(baseDate = new Date()) {
  const expiresAt = new Date(baseDate);
  expiresAt.setDate(expiresAt.getDate() + MESSAGE_TTL_DAYS);
  return expiresAt;
}

const MessageSchema = new mongoose.Schema(
  {
    hrUserId: {
      type: String,
      required: true,
      index: true
    },
    sender: {
      type: String,
      enum: ['hr', 'chanakya'],
      required: true
    },
    content: {
      type: String,
      required: true,
      maxlength: 2000
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => getExpiryDate(new Date())
    }
  },
  {
    versionKey: false
  }
);

MessageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
MessageSchema.index({ hrUserId: 1, timestamp: 1 });

MessageSchema.pre('validate', function addExpiryIfMissing(next) {
  if (!this.expiresAt) {
    this.expiresAt = getExpiryDate(this.timestamp || new Date());
  }

  next();
});

const Message = mongoose.models.Message || mongoose.model('Message', MessageSchema, 'messages');

export function computeExpiryFromTimestamp(timestamp = new Date()) {
  return getExpiryDate(timestamp);
}

export default Message;
