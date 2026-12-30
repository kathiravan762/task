import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from './models.js';
import { HttpError, parseCredentials } from './validate.js';

const sign = (user) => ({
  token: jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '2h' }),
  user: { email: user.email },
});

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  const { email, password } = parseCredentials(req.body);
  try {
    const user = await User.create({ email, passwordHash: await bcrypt.hash(password, 12) });
    res.status(201).json(sign(user));
  } catch (err) {
    if (err.code === 11000) throw new HttpError(409, 'That email is already registered');
    throw err;
  }
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = parseCredentials(req.body);
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    throw new HttpError(401, 'Wrong email or password');
  res.json(sign(user));
});

export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  try {
    if (scheme !== 'Bearer') throw new Error();
    req.userId = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }).sub;
  } catch {
    throw new HttpError(401, 'Please log in again');
  }
  next();
}
