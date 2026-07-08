const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/reports/summary
router.get('/summary', asyncHandler(async (req, res) => {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const [[accounts]] = await db.query(`
    SELECT SUM(CASE WHEN balance > 0 THEN balance ELSE 0 END) AS total_assets,
           SUM(CASE WHEN balance < 0 THEN ABS(balance) ELSE 0 END) AS total_liabilities,
           SUM(balance) AS net_worth
    FROM accounts WHERE is_active = TRUE
  `);
  const [[monthlyTx]] = await db.query(`
    SELECT SUM(CASE WHEN type='income' THEN amount ELSE 0 END) AS income,
           SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS expenses
    FROM transactions WHERE MONTH(date) = ? AND YEAR(date) = ?
  `, [month, year]);
  const [[investments]] = await db.query(`
    SELECT SUM(current_value) AS total_value, SUM(amount_invested) AS total_invested
    FROM investments WHERE is_active = TRUE
  `);
  const [[loans]] = await db.query(`
    SELECT COUNT(*) AS count, SUM(remaining_balance) AS total_debt
    FROM loans WHERE is_active = TRUE
  `);
  const [[savings]] = await db.query(`
    SELECT SUM(current_amount) AS saved, SUM(target_amount) AS target
    FROM savings_goals WHERE is_completed = FALSE
  `);

  res.json({
    success: true,
    data: {
      net_worth: accounts.net_worth || 0,
      total_assets: accounts.total_assets || 0,
      total_liabilities: accounts.total_liabilities || 0,
      monthly_income: monthlyTx.income || 0,
      monthly_expenses: monthlyTx.expenses || 0,
      monthly_balance: (monthlyTx.income || 0) - (monthlyTx.expenses || 0),
      investments_value: investments.total_value || 0,
      investments_roi: investments.total_invested > 0
        ? (((investments.total_value - investments.total_invested) / investments.total_invested) * 100).toFixed(2)
        : 0,
      active_loans: loans.count || 0,
      total_debt: loans.total_debt || 0,
      savings_saved: savings.saved || 0,
      savings_target: savings.target || 0,
    }
  });
}));

// GET /api/reports/monthly
router.get('/monthly', asyncHandler(async (req, res) => {
  const months = parseInt(req.query.months) || 12;
  const [rows] = await db.query(`
    SELECT
      YEAR(date) AS year,
      MONTH(date) AS month,
      DATE_FORMAT(MIN(date), '%b %Y') AS month_name,
      SUM(CASE WHEN type='income' THEN amount ELSE 0 END) AS income,
      SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS expenses,
      SUM(CASE WHEN type='income' THEN amount ELSE -amount END) AS balance
    FROM transactions
    WHERE date >= DATE_SUB(CURDATE(), INTERVAL ? MONTH)
    GROUP BY YEAR(date), MONTH(date)
    ORDER BY year, month
  `, [months]);
  res.json({ success: true, data: rows });
}));

// GET /api/reports/categories
router.get('/categories', asyncHandler(async (req, res) => {
  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();

  const [rows] = await db.query(`
    SELECT category, SUM(amount) AS total
    FROM transactions
    WHERE type = 'expense' AND MONTH(date) = ? AND YEAR(date) = ? AND category IS NOT NULL
    GROUP BY category
    ORDER BY total DESC
  `, [month, year]);

  const grand_total = rows.reduce((s, r) => s + parseFloat(r.total), 0);
  const withPct = rows.map(r => ({
    ...r,
    percentage: grand_total > 0 ? +((r.total / grand_total) * 100).toFixed(1) : 0
  }));

  res.json({ success: true, data: withPct, total: grand_total });
}));

// GET /api/reports/net-worth-history
router.get('/net-worth-history', asyncHandler(async (req, res) => {
  const [rows] = await db.query(`
    SELECT
      YEAR(date) AS year,
      MONTH(date) AS month,
      DATE_FORMAT(MIN(date), '%b %Y') AS month_name,
      SUM(CASE WHEN type='income' THEN amount ELSE -amount END) AS monthly_change
    FROM transactions
    WHERE date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
    GROUP BY YEAR(date), MONTH(date)
    ORDER BY year, month
  `);

  const [[current]] = await db.query('SELECT SUM(balance) AS net_worth FROM accounts WHERE is_active = TRUE');
  let running = parseFloat(current.net_worth) || 0;
  const history = [];
  for (let i = rows.length - 1; i >= 0; i--) {
    history.unshift({ month_name: rows[i].month_name, net_worth: +running.toFixed(2) });
    running -= parseFloat(rows[i].monthly_change);
  }

  res.json({ success: true, data: history });
}));

module.exports = router;