import express from 'express';
import mongoose from 'mongoose';
import { authRouter, requireAuth } from './auth.js';
import { taskRouter } from './tasks.js';
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

const { MONGODB_URI, JWT_SECRET, PORT = 4000 } = process.env;
if (!MONGODB_URI || !JWT_SECRET) throw new Error('Set MONGODB_URI and JWT_SECRET in server/.env');

const app = express();
app.use(express.json({ limit: '20kb' }));
app.use('/api/auth', authRouter);
app.use('/api/tasks', requireAuth, taskRouter);
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  const message = err.type === 'entity.parse.failed' ? 'Request body is not valid JSON'
    : status >= 500 ? 'Something went wrong on the server' : err.message;
  res.status(status).json({ error: message, fields: err.fields });
});

await mongoose.connect(MONGODB_URI);
app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));
