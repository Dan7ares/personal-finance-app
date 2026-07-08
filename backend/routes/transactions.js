const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

const DEFAULT_EXPENSE_CATEGORIES = ['Vivienda','Alimentación','Transporte','Salud','Educación','Entretenimiento','Ropa','Servicios','Deudas','Otros'];
const DEFAULT_INCOME_CATEGORIES = ['Salario','Freelance','Inversiones','Intereses','Alquiler','Otros'];

// GET /api/transactions/categories/list
router.get('/categories/list', asyncHandler(async (req, res) => {
  const [rows] = await db.query('SELECT DISTINCT category FROM transactions WHERE category IS NOT NULL ORDER BY category');
  const dbCats = rows.map(r => r.category);
  const all = [...new Set([...DEFAULT_EXPENSE_CATEGORIES, ...DEFAULT_INCOME_CATEGORIES, ...dbCats])].sort();
  res.json({ success: true, data: { all, expenses: DEFAULT_EXPENSE_CATEGORIES, income: DEFAULT_INCOME_CATEGORIES } });
}));

// GET /api/transactions/summary/monthly
router.get('/summary/monthly', asyncHandler(async (req, res) => {
  const [rows] = await db.query(`
    SELECT
      YEAR(date) AS year,
      MONTH(date) AS month,
      DATE_FORMAT(date, '%b %Y') AS month_name,
      SUM(CASE WHEN type='income' THEN amount ELSE 0 END) AS income,
      SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS expenses,
      SUM(CASE WHEN type='income' THEN amount ELSE -amount END) AS balance
    FROM transactions
    WHERE date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
    GROUP BY YEAR(date), MONTH(date)
    ORDER BY year, month
  `);
  res.json({ success: true, data: rows });
}));

// GET /api/transactions
router.get('/', asyncHandler(async (req, res) => {
  const { account_id, type, category, date_from, date_to, search, limit = 50, offset = 0 } = req.query;
  let conditions = [];
  let params = [];

  if (account_id) { conditions.push('t.account_id = ?'); params.push(account_id); }
  if (type) { conditions.push('t.type = ?'); params.push(type); }
  if (category) { conditions.push('t.category = ?'); params.push(category); }
  if (date_from) { conditions.push('t.date >= ?'); params.push(date_from); }
  if (date_to) { conditions.push('t.date <= ?'); params.push(date_to); }
  if (search) { conditions.push('(t.description LIKE ? OR t.notes LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  const [rows] = await db.query(
    `SELECT t.*, a.name AS account_name FROM transactions t
     LEFT JOIN accounts a ON t.account_id = a.id
     ${where} ORDER BY t.date DESC, t.id DESC LIMIT ? OFFSET ?`,
    [...params, parseInt(limit), parseInt(offset)]
  );
  const [countRow] = await db.query(`SELECT COUNT(*) AS total FROM transactions t ${where}`, params);
  const [summary] = await db.query(`
    SELECT
      SUM(CASE WHEN t.type='income' THEN t.amount ELSE 0 END) AS total_income,
      SUM(CASE WHEN t.type='expense' THEN t.amount ELSE 0 END) AS total_expenses
    FROM transactions t ${where}
  `, params);
  res.json({ success: true, data: rows, total: countRow[0].total, summary: summary[0] });
}));

// GET /api/transactions/:id
router.get('/:id', asyncHandler(async (req, res) => {
  const [rows] = await db.query(
    'SELECT t.*, a.name AS account_name FROM transactions t LEFT JOIN accounts a ON t.account_id = a.id WHERE t.id = ?',
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ success: false, error: 'Transacción no encontrada' });
  res.json({ success: true, data: rows[0] });
}));

// POST /api/transactions
router.post('/', asyncHandler(async (req, res) => {
  const { account_id, type, amount, category, subcategory, description, notes, date } = req.body;
  if (!type || !amount || !date) return res.status(400).json({ success: false, error: 'Tipo, monto y fecha son requeridos' });

  // Insertar la transacción y ajustar el balance de la cuenta de forma atómica: si el
  // UPDATE del balance fallara, no debe quedar la transacción insertada sin reflejar.
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [result] = await connection.query(
      'INSERT INTO transactions (account_id, type, amount, category, subcategory, description, notes, date) VALUES (?,?,?,?,?,?,?,?)',
      [account_id, type, amount, category, subcategory, description, notes, date]
    );

    // Actualizar balance de la cuenta
    if (account_id) {
      const balanceChange = type === 'income' ? amount : -amount;
      await connection.query('UPDATE accounts SET balance = balance + ? WHERE id = ?', [balanceChange, account_id]);
    }

    const [newTx] = await connection.query('SELECT * FROM transactions WHERE id = ?', [result.insertId]);
    await connection.commit();
    res.status(201).json({ success: true, data: newTx[0] });
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}));

// PUT /api/transactions/:id
router.put('/:id', asyncHandler(async (req, res) => {
  const { account_id, type, amount, category, subcategory, description, notes, date } = req.body;

  // Editar una transacción puede cambiar account_id, type o amount. Hay que revertir el
  // efecto anterior sobre el balance y aplicar el nuevo de forma atómica, para no dejar
  // los balances desincronizados si algo falla a mitad.
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [original] = await connection.query('SELECT * FROM transactions WHERE id = ?', [req.params.id]);
    if (!original.length) {
      await connection.rollback();
      return res.status(404).json({ success: false, error: 'Transacción no encontrada' });
    }
    const prev = original[0];

    await connection.query(
      'UPDATE transactions SET account_id=?, type=?, amount=?, category=?, subcategory=?, description=?, notes=?, date=? WHERE id=?',
      [account_id, type, amount, category, subcategory, description, notes, date, req.params.id]
    );

    // Revertir el efecto anterior sobre la cuenta original
    if (prev.account_id) {
      const reversal = prev.type === 'income' ? -prev.amount : prev.amount;
      await connection.query('UPDATE accounts SET balance = balance + ? WHERE id = ?', [reversal, prev.account_id]);
    }

    // Aplicar el nuevo efecto sobre la cuenta nueva (puede ser la misma u otra)
    if (account_id) {
      const balanceChange = type === 'income' ? amount : -amount;
      await connection.query('UPDATE accounts SET balance = balance + ? WHERE id = ?', [balanceChange, account_id]);
    }

    const [updated] = await connection.query('SELECT * FROM transactions WHERE id = ?', [req.params.id]);
    await connection.commit();
    res.json({ success: true, data: updated[0] });
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}));

// DELETE /api/transactions/:id
router.delete('/:id', asyncHandler(async (req, res) => {
  // Revertir el efecto sobre el balance y borrar la transacción de forma atómica, para no
  // dejar el balance ajustado con la transacción aún presente (o viceversa) si algo falla.
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [tx] = await connection.query('SELECT * FROM transactions WHERE id = ?', [req.params.id]);
    if (tx.length && tx[0].account_id) {
      const reversal = tx[0].type === 'income' ? -tx[0].amount : tx[0].amount;
      await connection.query('UPDATE accounts SET balance = balance + ? WHERE id = ?', [reversal, tx[0].account_id]);
    }
    await connection.query('DELETE FROM transactions WHERE id = ?', [req.params.id]);

    await connection.commit();
    res.json({ success: true, message: 'Transacción eliminada' });
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}));

module.exports = router;
