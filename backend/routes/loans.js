const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

// Calcula cuota mensual (PMT)
function calcPMT(principal, annualRate, months) {
  if (annualRate === 0) return principal / months;
  const r = annualRate / 100 / 12;
  return principal * (r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
}

// Genera tabla de amortización
function buildAmortization(principal, annualRate, months, monthlyPayment) {
  const r = annualRate / 100 / 12;
  let balance = principal;
  const table = [];
  for (let i = 1; i <= months; i++) {
    const interest = balance * r;
    const principalPaid = monthlyPayment - interest;
    balance = Math.max(0, balance - principalPaid);
    table.push({
      month: i,
      payment: +monthlyPayment.toFixed(2),
      principal: +principalPaid.toFixed(2),
      interest: +interest.toFixed(2),
      balance: +balance.toFixed(2)
    });
    if (balance <= 0) break;
  }
  return table;
}

// GET /api/loans/summary/stats
router.get('/summary/stats', asyncHandler(async (req, res) => {
  const [rows] = await db.query(`
    SELECT
      COUNT(*) AS loans_count,
      SUM(remaining_balance) AS total_debt,
      SUM(monthly_payment) AS total_monthly_payments
    FROM loans WHERE is_active = TRUE
  `);
  res.json({ success: true, data: rows[0] });
}));

// GET /api/loans
router.get('/', asyncHandler(async (req, res) => {
  const [loans] = await db.query('SELECT * FROM loans WHERE is_active = TRUE ORDER BY created_at DESC');
  const enriched = loans.map(loan => {
    const paid = loan.principal - (loan.remaining_balance || loan.principal);
    const progress = loan.principal > 0 ? (paid / loan.principal) * 100 : 0;
    return { ...loan, paid_amount: paid, progress_pct: +progress.toFixed(1) };
  });
  res.json({ success: true, data: enriched });
}));

// GET /api/loans/:id
router.get('/:id', asyncHandler(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM loans WHERE id = ? AND is_active = TRUE', [req.params.id]);
  if (!rows.length) return res.status(404).json({ success: false, error: 'Préstamo no encontrado' });
  const loan = rows[0];
  const table = buildAmortization(loan.principal, loan.interest_rate, loan.term_months, loan.monthly_payment);
  const [payments] = await db.query('SELECT * FROM loan_payments WHERE loan_id = ? ORDER BY payment_date DESC', [loan.id]);
  res.json({ success: true, data: { ...loan, amortization_table: table, payment_history: payments } });
}));

// POST /api/loans
router.post('/', asyncHandler(async (req, res) => {
  const { name, type, principal, interest_rate, term_months, start_date, lender, notes } = req.body;
  if (!name || !principal || !interest_rate || !term_months || !start_date)
    return res.status(400).json({ success: false, error: 'Faltan campos requeridos' });

  const monthly_payment = calcPMT(parseFloat(principal), parseFloat(interest_rate), parseInt(term_months));
  const [result] = await db.query(
    'INSERT INTO loans (name, type, principal, interest_rate, term_months, start_date, monthly_payment, remaining_balance, lender, notes) VALUES (?,?,?,?,?,?,?,?,?,?)',
    [name, type || 'personal', principal, interest_rate, term_months, start_date, +monthly_payment.toFixed(2), principal, lender, notes]
  );
  const [newLoan] = await db.query('SELECT * FROM loans WHERE id = ?', [result.insertId]);
  res.status(201).json({ success: true, data: newLoan[0] });
}));

// PUT /api/loans/:id
router.put('/:id', asyncHandler(async (req, res) => {
  const { name, type, principal, interest_rate, term_months, start_date, remaining_balance, total_paid, lender, notes } = req.body;
  const monthly_payment = calcPMT(parseFloat(principal), parseFloat(interest_rate), parseInt(term_months));
  await db.query(
    'UPDATE loans SET name=?, type=?, principal=?, interest_rate=?, term_months=?, start_date=?, monthly_payment=?, remaining_balance=?, total_paid=?, lender=?, notes=? WHERE id=?',
    [name, type, principal, interest_rate, term_months, start_date, +monthly_payment.toFixed(2), remaining_balance, total_paid, lender, notes, req.params.id]
  );
  const [updated] = await db.query('SELECT * FROM loans WHERE id = ?', [req.params.id]);
  res.json({ success: true, data: updated[0] });
}));

// DELETE /api/loans/:id
router.delete('/:id', asyncHandler(async (req, res) => {
  await db.query('UPDATE loans SET is_active = FALSE WHERE id = ?', [req.params.id]);
  res.json({ success: true, message: 'Préstamo eliminado' });
}));

// POST /api/loans/:id/payments
router.post('/:id/payments', asyncHandler(async (req, res) => {
  const { payment_date, amount, notes } = req.body;
  const [loan] = await db.query('SELECT * FROM loans WHERE id = ?', [req.params.id]);
  if (!loan.length) return res.status(404).json({ success: false, error: 'Préstamo no encontrado' });

  const r = loan[0].interest_rate / 100 / 12;
  const interest_paid = loan[0].remaining_balance * r;

  // Si el pago no cubre el interés del período, principal_paid sería negativo y el saldo
  // del préstamo subiría en lugar de bajar. Rechazar con un mensaje explicativo.
  if (amount <= interest_paid) {
    return res.status(400).json({
      success: false,
      error: `El pago (${amount}) no cubre el interés del período (${+interest_paid.toFixed(2)}). ` +
             `Debe ser mayor para amortizar capital.`
    });
  }

  const principal_paid = amount - interest_paid;
  const balance_after = Math.max(0, loan[0].remaining_balance - principal_paid);

  await db.query(
    'INSERT INTO loan_payments (loan_id, payment_date, amount, principal_paid, interest_paid, balance_after, notes) VALUES (?,?,?,?,?,?,?)',
    [req.params.id, payment_date, amount, +principal_paid.toFixed(2), +interest_paid.toFixed(2), +balance_after.toFixed(2), notes]
  );
  await db.query(
    'UPDATE loans SET remaining_balance=?, total_paid=total_paid+? WHERE id=?',
    [+balance_after.toFixed(2), amount, req.params.id]
  );
  res.status(201).json({ success: true, message: 'Pago registrado', balance_after: +balance_after.toFixed(2) });
}));

// GET /api/loans/:id/payments
router.get('/:id/payments', asyncHandler(async (req, res) => {
  const [payments] = await db.query('SELECT * FROM loan_payments WHERE loan_id = ? ORDER BY payment_date DESC', [req.params.id]);
  res.json({ success: true, data: payments });
}));

module.exports = router;
