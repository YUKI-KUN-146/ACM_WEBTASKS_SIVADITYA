import { Router } from 'express';
import { query } from '../db.js';
import { HttpError, asyncHandler } from '../middleware/errors.js';

const router = Router();

function validateCategory(body) {
  const name = String(body?.name ?? '').trim();
  const type = body?.type;
  const color = String(body?.color ?? '#6366f1');
  const details = {};
  if (!name || name.length > 50) details.name = 'Enter a name (up to 50 characters).';
  if (!['income', 'expense'].includes(type)) details.type = 'Type must be income or expense.';
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) details.color = 'Pick a valid colour.';
  if (Object.keys(details).length) throw new HttpError(400, 'Please fix the highlighted fields.', details);
  return { name, type, color };
}

const parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(400, 'Invalid id.');
  return id;
};

// READ
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      `SELECT id, name, type, color FROM categories WHERE user_id = $1 ORDER BY type, name`,
      [req.userId]
    );
    res.json(rows);
  })
);

// CREATE
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { name, type, color } = validateCategory(req.body);
    try {
      const { rows } = await query(
        `INSERT INTO categories (user_id, name, type, color) VALUES ($1, $2, $3, $4)
         RETURNING id, name, type, color`,
        [req.userId, name, type, color]
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      if (err.code === '23505') {
        throw new HttpError(409, `You already have a ${type} category called "${name}".`);
      }
      throw err;
    }
  })
);

// UPDATE
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const { name, type, color } = validateCategory(req.body);
    try {
      const { rows } = await query(
        `UPDATE categories SET name = $1, type = $2, color = $3
         WHERE id = $4 AND user_id = $5 RETURNING id, name, type, color`,
        [name, type, color, id, req.userId]
      );
      if (!rows[0]) throw new HttpError(404, 'Category not found.');
      res.json(rows[0]);
    } catch (err) {
      if (err.code === '23505') {
        throw new HttpError(409, `You already have a ${type} category called "${name}".`);
      }
      throw err;
    }
  })
);

// DELETE
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    try {
      const result = await query('DELETE FROM categories WHERE id = $1 AND user_id = $2', [
        id,
        req.userId,
      ]);
      if (!result.rowCount) throw new HttpError(404, 'Category not found.');
      res.status(204).end();
    } catch (err) {
      if (err.code === '23503') {
        throw new HttpError(409, 'This category has transactions. Move or delete them first.');
      }
      throw err;
    }
  })
);

export default router;
