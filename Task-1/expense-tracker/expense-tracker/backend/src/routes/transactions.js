import { Router } from 'express';
import { query } from '../db.js';
import { HttpError, asyncHandler } from '../middleware/errors.js';

const router = Router();

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

const parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(400, 'Invalid id.');
  return id;
};

const isRealDate = (s) => {
  if (!DATE_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

// first day of month and first day of next month, as YYYY-MM-DD
function monthRange(month) {
  const [y, m] = month.split('-').map(Number);
  const start = `${y}-${String(m).padStart(2, '0')}-01`;
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
  return [start, next];
}

async function validateTransaction(body, userId) {
  const details = {};
  const amount = Number(body?.amount);
  const categoryId = Number(body?.category_id);
  const date = String(body?.date ?? '');
  const note = String(body?.note ?? '').trim();

  if (!Number.isFinite(amount) || amount <= 0 || amount > 9999999999) {
    details.amount = 'Enter an amount greater than 0.';
  } else if (Math.round(amount * 100) / 100 !== amount) {
    details.amount = 'Use at most 2 decimal places.';
  }
  if (!isRealDate(date)) details.date = 'Enter a valid date.';
  if (note.length > 255) details.note = 'Notes can be up to 255 characters.';
  if (!Number.isInteger(categoryId) || categoryId < 1) {
    details.category_id = 'Choose a category.';
  } else {
    const cat = await query('SELECT id FROM categories WHERE id = $1 AND user_id = $2', [
      categoryId,
      userId,
    ]);
    if (!cat.rowCount) details.category_id = 'That category does not exist.';
  }
  if (Object.keys(details).length) throw new HttpError(400, 'Please fix the highlighted fields.', details);
  return { amount, categoryId, date, note };
}

// Base query: every transaction of the user with its running balance (computed over ALL
// of the user's history so the balance stays correct even when filters are applied).
const WITH_BALANCE = `
  SELECT t.id,
         t.amount::float8                         AS amount,
         to_char(t.txn_date, 'YYYY-MM-DD')        AS date,
         t.note,
         t.category_id,
         c.name                                   AS category_name,
         c.color                                  AS category_color,
         c.type                                   AS type,
         SUM(CASE WHEN c.type = 'income' THEN t.amount ELSE -t.amount END)
           OVER (ORDER BY t.txn_date, t.id)::float8 AS balance
  FROM transactions t
  JOIN categories c ON c.id = t.category_id
  WHERE t.user_id = $1`;

// READ (list + filters)  ?month=YYYY-MM &type=income|expense &category_id=1 &q=text
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { month, type, category_id: categoryId, q } = req.query;
    const params = [req.userId];
    const where = [];

    if (month) {
      if (!MONTH_RE.test(month)) throw new HttpError(400, 'month must look like 2026-07.');
      const [start, next] = monthRange(month);
      params.push(start, next);
      where.push(`date >= $${params.length - 1} AND date < $${params.length}`);
    }
    if (type) {
      if (!['income', 'expense'].includes(type)) throw new HttpError(400, 'Invalid type filter.');
      params.push(type);
      where.push(`type = $${params.length}`);
    }
    if (categoryId) {
      params.push(parseId(categoryId));
      where.push(`category_id = $${params.length}`);
    }
    if (q && String(q).trim()) {
      params.push(`%${String(q).trim().slice(0, 100)}%`);
      where.push(`(note ILIKE $${params.length} OR category_name ILIKE $${params.length})`);
    }

    const sql = `SELECT * FROM (${WITH_BALANCE}) x
                 ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
                 ORDER BY date DESC, id DESC`;
    const { rows } = await query(sql, params);
    res.json(rows);
  })
);

// SUMMARY  ?month=YYYY-MM  (omit month for all time)
router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const { month } = req.query;
    const params = [req.userId];
    let dateFilter = '';
    if (month) {
      if (!MONTH_RE.test(month)) throw new HttpError(400, 'month must look like 2026-07.');
      params.push(...monthRange(month));
      dateFilter = 'AND t.txn_date >= $2 AND t.txn_date < $3';
    }

    const totals = await query(
      `SELECT
         COALESCE(SUM(t.amount) FILTER (WHERE c.type = 'income'), 0)::float8  AS income,
         COALESCE(SUM(t.amount) FILTER (WHERE c.type = 'expense'), 0)::float8 AS expense,
         COUNT(*)::int AS count
       FROM transactions t JOIN categories c ON c.id = t.category_id
       WHERE t.user_id = $1 ${dateFilter}`,
      params
    );

    const overall = await query(
      `SELECT COALESCE(SUM(CASE WHEN c.type = 'income' THEN t.amount ELSE -t.amount END), 0)::float8 AS balance
       FROM transactions t JOIN categories c ON c.id = t.category_id
       WHERE t.user_id = $1`,
      [req.userId]
    );

    const byCategory = await query(
      `SELECT c.name, c.color, SUM(t.amount)::float8 AS total
       FROM transactions t JOIN categories c ON c.id = t.category_id
       WHERE t.user_id = $1 AND c.type = 'expense' ${dateFilter}
       GROUP BY c.id ORDER BY total DESC`,
      params
    );

    const { income, expense, count } = totals.rows[0];
    res.json({
      income,
      expense,
      net: Math.round((income - expense) * 100) / 100,
      count,
      balance: overall.rows[0].balance,
      expenseByCategory: byCategory.rows,
    });
  })
);

// READ one
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const { rows } = await query(`SELECT * FROM (${WITH_BALANCE}) x WHERE id = $2`, [req.userId, id]);
    if (!rows[0]) throw new HttpError(404, 'Transaction not found.');
    res.json(rows[0]);
  })
);

// CREATE
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { amount, categoryId, date, note } = await validateTransaction(req.body, req.userId);
    const { rows } = await query(
      `INSERT INTO transactions (user_id, category_id, amount, txn_date, note)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [req.userId, categoryId, amount, date, note]
    );
    const created = await query(`SELECT * FROM (${WITH_BALANCE}) x WHERE id = $2`, [
      req.userId,
      rows[0].id,
    ]);
    res.status(201).json(created.rows[0]);
  })
);

// UPDATE
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const { amount, categoryId, date, note } = await validateTransaction(req.body, req.userId);
    const result = await query(
      `UPDATE transactions
         SET category_id = $1, amount = $2, txn_date = $3, note = $4, updated_at = NOW()
       WHERE id = $5 AND user_id = $6`,
      [categoryId, amount, date, note, id, req.userId]
    );
    if (!result.rowCount) throw new HttpError(404, 'Transaction not found.');
    const updated = await query(`SELECT * FROM (${WITH_BALANCE}) x WHERE id = $2`, [req.userId, id]);
    res.json(updated.rows[0]);
  })
);

// DELETE
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const result = await query('DELETE FROM transactions WHERE id = $1 AND user_id = $2', [
      id,
      req.userId,
    ]);
    if (!result.rowCount) throw new HttpError(404, 'Transaction not found.');
    res.status(204).end();
  })
);

export default router;
