import { Router } from 'express';
import mongoose from 'mongoose';
import { Task, STATUSES, PRIORITIES } from './models.js';
import { HttpError, parseTask } from './validate.js';

export const taskRouter = Router();

// Matching on owner too means other users' tasks look like they don't exist.
const owned = (req) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Task not found');
  return { _id: req.params.id, owner: req.userId };
};
const found = (task) => {
  if (!task) throw new HttpError(404, 'Task not found');
  return task;
};

taskRouter.get('/', async (req, res) => {
  const { search, status, priority, order = 'asc' } = req.query;
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 10);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50)
    throw new HttpError(400, 'page must be 1 or more, and limit 1 to 50');
  if (!['asc', 'desc'].includes(order)) throw new HttpError(400, 'order must be asc or desc');
  if (status && !STATUSES.includes(status)) throw new HttpError(400, 'Unknown status');
  if (priority && !PRIORITIES.includes(priority)) throw new HttpError(400, 'Unknown priority');

  const filter = { owner: req.userId };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (typeof search === 'string' && search.trim()) {
    const literal = search.trim().slice(0, 120).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.title = { $regex: literal, $options: 'i' };
  }

  const dir = order === 'asc' ? 1 : -1;
  const [tasks, total] = await Promise.all([
    Task.find(filter).sort({ dueDate: dir, _id: dir }).skip((page - 1) * limit).limit(limit),
    Task.countDocuments(filter),
  ]);
  res.json({ tasks, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

// Must be declared before "/:id".
taskRouter.get('/stats', async (req, res) => {
  const rows = await Task.aggregate([
    // aggregate() does not cast strings to ObjectId
    { $match: { owner: new mongoose.Types.ObjectId(req.userId) } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const row of rows) counts[row._id] = row.count;
  res.json(counts);
});

taskRouter.post('/', async (req, res) => {
  res.status(201).json(await Task.create({ ...parseTask(req.body), owner: req.userId }));
});

taskRouter.get('/:id', async (req, res) => {
  res.json(found(await Task.findOne(owned(req))));
});

taskRouter.put('/:id', async (req, res) => {
  const filter = owned(req);
  const data = parseTask(req.body);
  res.json(found(await Task.findOneAndUpdate(filter, data, { new: true, runValidators: true })));
});

taskRouter.delete('/:id', async (req, res) => {
  found(await Task.findOneAndDelete(owned(req)));
  res.status(204).end();
});
