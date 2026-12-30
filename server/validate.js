import { STATUSES, PRIORITIES } from './models.js';

export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    Object.assign(this, { status, fields });
  }
}

const check = (fields) => {
  if (Object.keys(fields).length) throw new HttpError(400, 'Validation failed', fields);
};

export function parseCredentials(body = {}) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const fields = {};
  if (!/^\S+@\S+\.\S+$/.test(email)) fields.email = 'Enter a valid email';
  // bcrypt ignores anything past 72 bytes
  if (password.length < 8 || Buffer.byteLength(password) > 72) fields.password = 'Use 8 to 72 characters';
  check(fields);
  return { email, password };
}

export function parseTask(body = {}) {
  const { title, description = '', status = 'todo', priority = 'medium', dueDate } = body;
  const fields = {};
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 120)
    fields.title = 'Title is required (120 characters max)';
  if (typeof description !== 'string' || description.length > 2000)
    fields.description = 'Description must be text (2000 characters max)';
  if (!STATUSES.includes(status)) fields.status = `Use one of: ${STATUSES.join(', ')}`;
  if (!PRIORITIES.includes(priority)) fields.priority = `Use one of: ${PRIORITIES.join(', ')}`;
  const date = new Date(`${dueDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || !date.toISOString().startsWith(`${dueDate}T`))
    fields.dueDate = 'Use a real date as YYYY-MM-DD';
  check(fields);
  // Only listed fields are returned, so a client cannot set "owner".
  return { title: title.trim(), description: description.trim(), status, priority, dueDate: date };
}
