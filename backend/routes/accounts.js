const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/accounts - Listar todas las cuentas
router.get('/', asyncHandler(async (req, res) => {
  const [accounts] = await db.query(
    'SELECT * FROM accounts WHERE is_active = TRUE ORDER BY type, name'
  );
  const [totals] = await db.query(`
    SELECT
      SUM(CASE WHEN balance > 0 THEN balance ELSE 0 END) AS total_assets,
      SUM(CASE WHEN balance < 0 THEN ABS(balance) ELSE 0 END) AS total_liabilities,
      SUM(balance) AS net_worth
    FROM accounts WHERE is_active = TRUE
  `);
  res.json({ success: true, data: accounts, summary: totals[0] });
}));

// GET /api/accounts/summary/totals
router.get('/summary/totals', asyncHandler(async (req, res) => {
  const [totals] = await db.query(`
    SELECT
      SUM(CASE WHEN balance > 0 THEN balance ELSE 0 END) AS total_assets,
      SUM(CASE WHEN balance < 0 THEN ABS(balance) ELSE 0 END) AS total_liabilities,
      SUM(balance) AS net_worth,
      COUNT(*) AS accounts_count
    FROM accounts WHERE is_active = TRUE
  `);
  res.json({ success: true, data: totals[0] });
}));

// GET /api/accounts/:id
router.get('/:id', asyncHandler(async (req, res) => {
  const [accounts] = await db.query('SELECT * FROM accounts WHERE id = ? AND is_active = TRUE', [req.params.id]);
  if (!accounts.length) return res.status(404).json({ success: false, error: 'Cuenta no encontrada' });
  const [transactions] = await db.query(
    'SELECT * FROM transactions WHERE account_id = ? ORDER BY date DESC LIMIT 10',
    [req.params.id]
  );
  res.json({ success: true, data: { ...accounts[0], recent_transactions: transactions } });
}));

// POST /api/accounts
router.post('/', asyncHandler(async (req, res) => {
  const { name, type, balance, currency, institution, color } = req.body;
  if (!name) return res.status(400).json({ success: false, error: 'El nombre es requerido' });
  const [result] = await db.query(
    'INSERT INTO accounts (name, type, balance, currency, institution, color) VALUES (?, ?, ?, ?, ?, ?)',
    [name, type || 'checking', balance || 0, currency || 'USD', institution, color || '#1a56db']
  );
  const [newAccount] = await db.query('SELECT * FROM accounts WHERE id = ?', [result.insertId]);
  res.status(201).json({ success: true, data: newAccount[0] });
}));

// PUT /api/accounts/:id
router.put('/:id', asyncHandler(async (req, res) => {
  const { name, type, balance, currency, institution, color } = req.body;
  await db.query(
    'UPDATE accounts SET name=?, type=?, balance=?, currency=?, institution=?, color=? WHERE id=?',
    [name, type, balance, currency, institution, color, req.params.id]
  );
  const [updated] = await db.query('SELECT * FROM accounts WHERE id = ?', [req.params.id]);
  res.json({ success: true, data: updated[0] });
}));

// DELETE /api/accounts/:id
router.delete('/:id', asyncHandler(async (req, res) => {
  await db.query('UPDATE accounts SET is_active = FALSE WHERE id = ?', [req.params.id]);
  res.json({ success: true, message: 'Cuenta eliminada correctamente' });
}));

module.exports = router;
