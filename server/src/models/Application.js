import mongoose from 'mongoose';

export const APPLICATION_STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'];

const applicationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  company: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  role: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  status: {
    type: String,
    enum: APPLICATION_STATUSES,
    default: 'Applied',
  },
  deadline: {
    type: Date,
    default: null,
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 2000,
    default: '',
  },
}, { timestamps: true });

applicationSchema.index({ user: 1, updatedAt: -1 });

export default mongoose.model('Application', applicationSchema);
