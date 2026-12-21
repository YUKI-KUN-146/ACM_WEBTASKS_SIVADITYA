import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool, query } from '../db.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { HttpError, asyncHandler } from '../middleware/errors.js';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DEFAULT_CATEGORIES = [
  ['Salary', 'income', '#16a34a'],
  ['Freelance', 'income', '#0d9488'],
  ['Food', 'expense', '#f97316'],
  ['Transport', 'expense', '#3b82f6'],
  ['Rent', 'expense', '#8b5cf6'],
  ['Shopping', 'expense', '#ec4899'],
  ['Entertainment', 'expense', '#eab308'],
  ['Health', 'expense', '#ef4444'],
  ['Other', 'expense', '#64748b'],
];

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email });

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    const details = {};
    if (!name || name.length > 100) details.name = 'Enter your name (up to 100 characters).';
    if (!EMAIL_RE.test(email) || email.length > 255) details.email = 'Enter a valid email address.';
    if (password.length < 6 || password.length > 72) {
      details.password = 'Password must be 6 to 72 characters.';
    }
    if (Object.keys(details).length) throw new HttpError(400, 'Please fix the highlighted fields.', details);

    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rowCount) {
      throw new HttpError(409, 'An account with this email already exists.', {
        email: 'This email is already registered.',
      });
    }

    const hash = await bcrypt.hash(password, 10);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
        [name, email, hash]
      );
      const user = rows[0];
      for (const [catName, type, color] of DEFAULT_CATEGORIES) {
        await client.query(
          'INSERT INTO categories (user_id, name, type, color) VALUES ($1, $2, $3, $4)',
          [user.id, catName, type, color]
        );
      }
      await client.query('COMMIT');
      res.status(201).json({ token: signToken(user), user: publicUser(user) });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (!email || !password) throw new HttpError(400, 'Enter your email and password.');

    const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];
    const ok = user && (await bcrypt.compare(password, user.password_hash));
    if (!ok) throw new HttpError(401, 'Incorrect email or password.');

    res.json({ token: signToken(user), user: publicUser(user) });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { rows } = await query('SELECT id, name, email FROM users WHERE id = $1', [req.userId]);
    if (!rows[0]) throw new HttpError(401, 'Account no longer exists.');
    res.json({ user: rows[0] });
  })
);

export default router;
