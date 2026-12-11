import { Router } from 'express';
import mongoose from 'mongoose';
import Application, { APPLICATION_STATUSES } from '../models/Application.js';
import { requireAuth } from '../middleware/auth.js';
import { validateApplication } from '../utils/validation.js';

const router = Router();
router.use(requireAuth);

router.get('/stats', async (req, res) => {
  const rawOffset = req.query.timezoneOffset;
  const timezoneOffset = rawOffset === undefined ? 0 : Number(rawOffset);
  if (
    (rawOffset !== undefined && typeof rawOffset !== 'string')
    || !Number.isInteger(timezoneOffset)
    || timezoneOffset < -840
    || timezoneOffset > 840
  ) {
    return res.status(400).json({ message: 'timezoneOffset must be an integer between -840 and 840.' });
  }
  const { start, end } = deadlineWindow(timezoneOffset);
  const [grouped, dueSoon] = await Promise.all([
    Application.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.userId) } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.countDocuments({
      user: req.userId,
      status: { $in: ['Applied', 'Interview'] },
      deadline: { $gte: start, $lt: end },
    }),
  ]);
  const counts = Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, 0]));
  for (const item of grouped) counts[item._id] = item.count;
  return res.json({ total: Object.values(counts).reduce((sum, count) => sum + count, 0), dueSoon, counts });
});

function deadlineWindow(timezoneOffset) {
  const localNow = new Date(Date.now() - timezoneOffset * 60_000);
  const localMidnight = Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate());
  const start = new Date(localMidnight + timezoneOffset * 60_000);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 8);
  return { start, end };
}

router.get('/', async (req, res) => {
  const filter = { user: req.userId };
  if (req.query.status && req.query.status !== 'All') {
    if (!APPLICATION_STATUSES.includes(req.query.status)) {
      return res.status(400).json({ message: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}.` });
    }
    filter.status = req.query.status;
  }
  const applications = await Application.find(filter).sort({ updatedAt: -1 });
  return res.json({ applications });
});

router.post('/', async (req, res) => {
  const { errors, value } = validateApplication(req.body);
  if (errors.length) return res.status(400).json({ message: errors[0], errors });
  const application = await Application.create({ ...value, user: req.userId });
  return res.status(201).json({ application });
});

router.patch('/:id', async (req, res) => {
  const { errors, value } = validateApplication(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ message: errors[0], errors });
  if (!Object.keys(value).length) {
    return res.status(400).json({ message: 'Provide at least one field to update.' });
  }
  const application = await Application.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    value,
    { returnDocument: 'after', runValidators: true },
  );
  if (!application) return res.status(404).json({ message: 'Application not found.' });
  return res.json({ application });
});

router.delete('/:id', async (req, res) => {
  const application = await Application.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!application) return res.status(404).json({ message: 'Application not found.' });
  return res.status(204).end();
});

export default router;
