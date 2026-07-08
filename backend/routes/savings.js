const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/savings/summary/stats
router.get('/summary/stats', asyncHandler(async (req, res) => {
  // Criterio unificado con reports.js (dashboard): los totales monetarios
  // (total_saved / total_target) reflejan solo metas ACTIVAS (is_completed = FALSE),
  // para que coincidan con el resumen del dashboard. Los conteos (goals_count,
  // completed_count) siguen siendo globales para que la página muestre todas las metas.
  const [rows] = await db.query(`
    SELECT
      COUNT(*) AS goals_count,
      SUM(CASE WHEN is_completed = FALSE THEN current_amount ELSE 0 END) AS total_saved,
      SUM(CASE WHEN is_completed = FALSE THEN target_amount ELSE 0 END) AS total_target,
      SUM(CASE WHEN is_completed = TRUE THEN 1 ELSE 0 END) AS completed_count
    FROM savings_goals
  `);
  const d = rows[0];
  const pct = d.total_target > 0 ? (d.total_saved / d.total_target * 100).toFixed(1) : 0;
  res.json({ success: true, data: { ...d, overall_progress_pct: +pct } });
}));

// GET /api/savings
router.get('/', asyncHandler(async (req, res) => {
  // priority es un enum textual: ordenar por FIELD para respetar high > medium > low
  // (ORDER BY priority DESC ordenaría alfabéticamente: medium > low > high).
  const [rows] = await db.query("SELECT * FROM savings_goals ORDER BY FIELD(priority,'high','medium','low'), created_at DESC");
  const enriched = rows.map(g => {
    const pct = g.target_amount > 0 ? (g.current_amount / g.target_amount * 100).toFixed(1) : 0;
    let monthly_required = null;
    let days_remaining = null;
    if (g.deadline) {
      const diff = new Date(g.deadline) - new Date();
      days_remaining = Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
      const months_remaining = Math.max(1, Math.ceil(days_remaining / 30));
      monthly_required = ((g.target_amount - g.current_amount) / months_remaining).toFixed(2);
    }
    return { ...g, progress_pct: +pct, monthly_required: monthly_required ? +monthly_required : null, days_remaining };
  });
  res.json({ success: true, data: enriched });
}));

// GET /api/savings/:id
router.get('/:id', asyncHandler(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM savings_goals WHERE id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ success: false, error: 'Meta no encontrada' });
  const [contributions] = await db.query('SELECT * FROM savings_contributions WHERE goal_id = ? ORDER BY date DESC', [req.params.id]);
  res.json({ success: true, data: { ...rows[0], contributions } });
}));

// POST /api/savings
router.post('/', asyncHandler(async (req, res) => {
  const { name, description, target_amount, current_amount, deadline, priority, category, color, icon } = req.body;
  if (!name || !target_amount) return res.status(400).json({ success: false, error: 'Nombre y monto objetivo son requeridos' });
  const [result] = await db.query(
    'INSERT INTO savings_goals (name, description, target_amount, current_amount, deadline, priority, category, color, icon) VALUES (?,?,?,?,?,?,?,?,?)',
    [name, description, target_amount, current_amount || 0, deadline || null, priority || 'medium', category, color || '#0e9f6e', icon || '🎯']
  );
  const [newGoal] = await db.query('SELECT * FROM savings_goals WHERE id = ?', [result.insertId]);
  res.status(201).json({ success: true, data: newGoal[0] });
}));

// PUT /api/savings/:id
router.put('/:id', asyncHandler(async (req, res) => {
  const { name, description, target_amount, current_amount, deadline, priority, category, color, icon, is_completed } = req.body;
  await db.query(
    'UPDATE savings_goals SET name=?, description=?, target_amount=?, current_amount=?, deadline=?, priority=?, category=?, color=?, icon=?, is_completed=? WHERE id=?',
    [name, description, target_amount, current_amount, deadline || null, priority, category, color, icon, is_completed || false, req.params.id]
  );
  const [updated] = await db.query('SELECT * FROM savings_goals WHERE id = ?', [req.params.id]);
  res.json({ success: true, data: updated[0] });
}));

// DELETE /api/savings/:id
router.delete('/:id', asyncHandler(async (req, res) => {
  await db.query('DELETE FROM savings_goals WHERE id = ?', [req.params.id]);
  res.json({ success: true, message: 'Meta eliminada' });
}));

// POST /api/savings/:id/contributions
router.post('/:id/contributions', asyncHandler(async (req, res) => {
  const { amount, date, notes } = req.body;
  await db.query('INSERT INTO savings_contributions (goal_id, amount, date, notes) VALUES (?,?,?,?)', [req.params.id, amount, date, notes]);
  await db.query('UPDATE savings_goals SET current_amount = current_amount + ? WHERE id = ?', [amount, req.params.id]);
  const [updated] = await db.query('SELECT * FROM savings_goals WHERE id = ?', [req.params.id]);
  if (updated[0].current_amount >= updated[0].target_amount) {
    await db.query('UPDATE savings_goals SET is_completed = TRUE WHERE id = ?', [req.params.id]);
  }
  res.status(201).json({ success: true, message: 'Aporte registrado', data: updated[0] });
}));

module.exports = router;
