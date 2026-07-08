const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/investments/summary/portfolio
router.get('/summary/portfolio', asyncHandler(async (req, res) => {
  const [rows] = await db.query(`
    SELECT
      SUM(amount_invested) AS total_invested,
      SUM(current_value) AS total_value,
      SUM(current_value - amount_invested) AS total_gain,
      type,
      COUNT(*) AS count
    FROM investments WHERE is_active = TRUE
    GROUP BY type
  `);
  const [totals] = await db.query(`
    SELECT
      SUM(amount_invested) AS total_invested,
      SUM(current_value) AS total_value,
      SUM(current_value - amount_invested) AS total_gain,
      COUNT(*) AS investments_count
    FROM investments WHERE is_active = TRUE
  `);
  const t = totals[0];
  const roi_pct = t.total_invested > 0 ? ((t.total_gain / t.total_invested) * 100).toFixed(2) : 0;
  res.json({ success: true, data: { ...t, roi_pct: +roi_pct, by_type: rows } });
}));

// GET /api/investments
router.get('/', asyncHandler(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM investments WHERE is_active = TRUE ORDER BY created_at DESC');
  const enriched = rows.map(inv => {
    const gain = (inv.current_value || inv.amount_invested) - inv.amount_invested;
    const roi = inv.amount_invested > 0 ? (gain / inv.amount_invested * 100).toFixed(2) : 0;
    return { ...inv, gain, roi_pct: +roi };
  });
  res.json({ success: true, data: enriched });
}));

// GET /api/investments/:id
router.get('/:id', asyncHandler(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM investments WHERE id = ? AND is_active = TRUE', [req.params.id]);
  if (!rows.length) return res.status(404).json({ success: false, error: 'Inversión no encontrada' });
  res.json({ success: true, data: rows[0] });
}));

// POST /api/investments
router.post('/', asyncHandler(async (req, res) => {
  const { name, type, symbol, quantity, purchase_price, current_price, amount_invested, current_value, purchase_date, platform, notes } = req.body;
  if (!name || !amount_invested || !purchase_date)
    return res.status(400).json({ success: false, error: 'Nombre, monto invertido y fecha son requeridos' });
  const [result] = await db.query(
    'INSERT INTO investments (name, type, symbol, quantity, purchase_price, current_price, amount_invested, current_value, purchase_date, platform, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    [name, type || 'stocks', symbol, quantity, purchase_price, current_price || purchase_price, amount_invested, current_value || amount_invested, purchase_date, platform, notes]
  );
  const [newInv] = await db.query('SELECT * FROM investments WHERE id = ?', [result.insertId]);
  res.status(201).json({ success: true, data: newInv[0] });
}));

// PUT /api/investments/:id
router.put('/:id', asyncHandler(async (req, res) => {
  const { name, type, symbol, quantity, purchase_price, current_price, amount_invested, current_value, purchase_date, platform, notes } = req.body;
  await db.query(
    'UPDATE investments SET name=?, type=?, symbol=?, quantity=?, purchase_price=?, current_price=?, amount_invested=?, current_value=?, purchase_date=?, platform=?, notes=? WHERE id=?',
    [name, type, symbol, quantity, purchase_price, current_price, amount_invested, current_value, purchase_date, platform, notes, req.params.id]
  );
  const [updated] = await db.query('SELECT * FROM investments WHERE id = ?', [req.params.id]);
  res.json({ success: true, data: updated[0] });
}));

// DELETE /api/investments/:id
router.delete('/:id', asyncHandler(async (req, res) => {
  await db.query('UPDATE investments SET is_active = FALSE WHERE id = ?', [req.params.id]);
  res.json({ success: true, message: 'Inversión eliminada' });
}));

module.exports = router;
