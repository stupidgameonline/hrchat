import mongoose from 'mongoose';

const HrUserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    userId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 40
    },
    passwordHash: {
      type: String,
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    },
    agreedToTerms: {
      type: Boolean,
      default: false
    },
    agreedAt: {
      type: Date,
      default: null
    }
  },
  {
    versionKey: false
  }
);

const HrUser = mongoose.models.HrUser || mongoose.model('HrUser', HrUserSchema, 'hr_users');

export default HrUser;
