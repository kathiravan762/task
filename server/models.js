import mongoose from 'mongoose';

export const STATUSES = ['todo', 'in-progress', 'done'];
export const PRIORITIES = ['low', 'medium', 'high'];

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
}, { timestamps: true });

const taskSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  status: { type: String, enum: STATUSES, default: 'todo' },
  priority: { type: String, enum: PRIORITIES, default: 'medium' },
  dueDate: { type: Date, required: true },
}, { timestamps: true });

// Every query is scoped by owner; these cover due-date sorting and filtering.
taskSchema.index({ owner: 1, dueDate: 1 });
taskSchema.index({ owner: 1, status: 1, priority: 1 });

export const User = mongoose.model('User', userSchema);
export const Task = mongoose.model('Task', taskSchema);
