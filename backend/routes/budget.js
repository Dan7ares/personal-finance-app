const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/budget
router.get('/', asyncHandler(async (req, res) => {
  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();
  const [rows] = await db.query(
    'SELECT * FROM budget_categories WHERE month = ? AND year = ? ORDER BY type, name',
    [month, year]
  );
  res.json({ success: true, data: rows, period: { month, year } });
}));

// GET /api/budget/comparison
router.get('/comparison', asyncHandler(async (req, res) => {
  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();

  const [budgets] = await db.query(
    'SELECT * FROM budget_categories WHERE month = ? AND year = ?',
    [month, year]
  );

  const [actuals] = await db.query(`
    SELECT category, SUM(amount) AS actual_spent
    FROM transactions
    WHERE MONTH(date) = ? AND YEAR(date) = ? AND type = 'expense'
    GROUP BY category
  `, [month, year]);

  const actualMap = {};
  actuals.forEach(a => { actualMap[a.category] = a.actual_spent; });

  const comparison = budgets.map(b => {
    const actual = actualMap[b.name] || 0;
    const utilization = b.monthly_limit > 0 ? (actual / b.monthly_limit * 100).toFixed(1) : 0;
    return { ...b, actual_spent: actual, utilization_pct: +utilization, remaining: b.monthly_limit - actual };
  });

  res.json({ success: true, data: comparison, period: { month, year } });
}));

// POST /api/budget
router.post('/', asyncHandler(async (req, res) => {
  const now = new Date();
  const { name, type, monthly_limit, color, icon, month = now.getMonth() + 1, year = now.getFullYear() } = req.body;
  if (!name || !monthly_limit) return res.status(400).json({ success: false, error: 'Nombre y límite son requeridos' });
  const [result] = await db.query(
    'INSERT INTO budget_categories (name, type, monthly_limit, color, icon, month, year) VALUES (?,?,?,?,?,?,?)',
    [name, type || 'expense', monthly_limit, color || '#1a56db', icon, month, year]
  );
  const [newCat] = await db.query('SELECT * FROM budget_categories WHERE id = ?', [result.insertId]);
  res.status(201).json({ success: true, data: newCat[0] });
}));

// PUT /api/budget/:id
router.put('/:id', asyncHandler(async (req, res) => {
  const { name, type, monthly_limit, color, icon } = req.body;
  await db.query(
    'UPDATE budget_categories SET name=?, type=?, monthly_limit=?, color=?, icon=? WHERE id=?',
    [name, type, monthly_limit, color, icon, req.params.id]
  );
  const [updated] = await db.query('SELECT * FROM budget_categories WHERE id = ?', [req.params.id]);
  res.json({ success: true, data: updated[0] });
}));

// DELETE /api/budget/:id
router.delete('/:id', asyncHandler(async (req, res) => {
  await db.query('DELETE FROM budget_categories WHERE id = ?', [req.params.id]);
  res.json({ success: true, message: 'Categoría eliminada' });
}));

module.exports = router;
