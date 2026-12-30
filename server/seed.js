import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Task } from './models.js';

const { MONGODB_URI, SEED_PASSWORD = '' } = process.env;
if (SEED_PASSWORD.length < 8) throw new Error('Set SEED_PASSWORD (8+ characters) in server/.env');

await mongoose.connect(MONGODB_URI);
const email = 'demo@example.com';
const user = await User.findOneAndUpdate(
  { email },
  { passwordHash: await bcrypt.hash(SEED_PASSWORD, 12) },
  { upsert: true, new: true },
);
await Task.deleteMany({ owner: user._id }); // only the demo user's tasks

const titles = ['Draft project plan', 'Buy office supplies', 'Review pull request', 'Book meeting room',
  'Update documentation', 'Fix login bug', 'Send sample invoice', 'Plan team lunch',
  'Back up test data', 'Write release notes', 'Clean up backlog', 'Prepare demo'];
await Task.insertMany(titles.map((title, i) => ({
  owner: user._id,
  title,
  description: 'Sample task',
  status: ['todo', 'in-progress', 'done'][i % 3],
  priority: ['low', 'medium', 'high'][(i + 1) % 3],
  dueDate: new Date(Date.UTC(2027, 0, 4 + i * 2)),
})));
console.log(`Seeded ${titles.length} tasks for ${email}`);
await mongoose.disconnect();
