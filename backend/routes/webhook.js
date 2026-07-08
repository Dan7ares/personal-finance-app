const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

// ============================================================
// Parser de mensajes de Telegram
// Formatos soportados:
//   ingreso 5000
//   ingreso 5000 Salario
//   egreso 1500 Alquiler pago mensual
//   gasto 200 Comida restaurante centro
// ============================================================
function parseMessage(text) {
  if (!text) return null;
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return null;

  const keyword = words[0].toLowerCase();
  let type = null;

  if (['ingreso', 'income', 'entrada', 'recibí', 'recibi'].includes(keyword)) {
    type = 'income';
  } else if (['egreso', 'gasto', 'expense', 'salida', 'pago', 'gasté', 'gaste', 'pagué', 'pague'].includes(keyword)) {
    type = 'expense';
  } else {
    return null;
  }

  const amount = parseFloat(words[1].replace(/[,$]/g, ''));
  if (isNaN(amount) || amount <= 0) return null;

  const rawCategory = words[2] || '';
  const category = rawCategory
    ? rawCategory.charAt(0).toUpperCase() + rawCategory.slice(1).toLowerCase()
    : (type === 'income' ? 'Otros' : 'Otros');

  const description = words.slice(3).join(' ') || (type === 'income' ? 'Ingreso vía Telegram' : 'Gasto vía Telegram');

  return { type, amount, category, description };
}

// ============================================================
// POST /api/webhook/telegram
// Llamado desde N8N con datos del bot de Telegram
// Headers opcionales:  x-webhook-token: <WEBHOOK_SECRET>
// Body esperado (opción A - mensaje libre):
//   { "message": "ingreso 5000 Salario", "telegram_user": "juan" }
// Body esperado (opción B - estructurado):
//   { "type": "income", "amount": 5000, "category": "Salario",
//     "description": "...", "account_id": 1 }
// ============================================================
router.post('/telegram', asyncHandler(async (req, res) => {
  // WEBHOOK_SECRET es obligatorio: sin él el webhook quedaría público. No aceptar peticiones.
  if (!process.env.WEBHOOK_SECRET) {
    return res.status(503).json({
      success: false,
      error: 'Webhook no configurado: falta WEBHOOK_SECRET en el servidor',
      reply: '⚙️ El webhook no está disponible. Falta configurar WEBHOOK_SECRET en el servidor.'
    });
  }

  // Validar token secreto
  const token = req.headers['x-webhook-token'] || req.body.token;
  if (token !== process.env.WEBHOOK_SECRET) {
    return res.status(401).json({
      success: false,
      error: 'Token inválido',
      reply: '🔒 Acceso denegado. Token incorrecto.'
    });
  }

  let { type, amount, category, description, account_id, message, telegram_user } = req.body;

  // Opción A: mensaje de texto libre → parsear
  if (message && !type) {
    const parsed = parseMessage(message);
    if (!parsed) {
      return res.status(400).json({
        success: false,
        error: 'Formato de mensaje inválido',
        reply:
          '❌ No entendí el mensaje. Usa este formato:\n\n' +
          '📈 *ingreso [monto] [categoría] [descripción]*\n' +
          '📉 *egreso [monto] [categoría] [descripción]*\n\n' +
          'Ejemplos:\n' +
          '• ingreso 5000 Salario pago quincenal\n' +
          '• gasto 120 Alimentación mercado semanal\n' +
          '• egreso 850 Vivienda alquiler enero'
      });
    }
    type = parsed.type;
    amount = parsed.amount;
    category = parsed.category;
    description = parsed.description;
  }

  // Validaciones básicas
  if (!type || !['income', 'expense'].includes(type)) {
    return res.status(400).json({
      success: false,
      error: 'El campo "type" debe ser "income" o "expense"',
      reply: '❌ Tipo inválido. Debe ser income o expense.'
    });
  }

  amount = parseFloat(String(amount).replace(/[,$]/g, ''));
  if (isNaN(amount) || amount <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Monto inválido o negativo',
      reply: '❌ El monto no es válido. Ingresa un número positivo.'
    });
  }

  const today = new Date().toISOString().split('T')[0];
  category = category || (type === 'income' ? 'Otros' : 'Otros');
  const userLabel = telegram_user ? ` - @${telegram_user}` : '';
  description = description || (type === 'income' ? `Ingreso vía Telegram${userLabel}` : `Gasto vía Telegram${userLabel}`);

  // Usar cuenta predeterminada si no se especifica
  if (!account_id) {
    const [accounts] = await db.query(
      'SELECT id, name FROM accounts WHERE is_active = TRUE ORDER BY id LIMIT 1'
    );
    if (accounts.length) account_id = accounts[0].id;
  }

  // Insertar transacción
  const [result] = await db.query(
    `INSERT INTO transactions (account_id, type, amount, category, description, notes, date)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      account_id || null,
      type,
      amount,
      category,
      description,
      `Fuente: Bot Telegram${userLabel}`,
      today
    ]
  );

  // Actualizar balance de la cuenta
  if (account_id) {
    const balanceChange = type === 'income' ? amount : -amount;
    await db.query('UPDATE accounts SET balance = balance + ? WHERE id = ?', [balanceChange, account_id]);
  }

  // Obtener nombre de cuenta para la respuesta
  let accountName = 'Sin cuenta asignada';
  if (account_id) {
    const [acc] = await db.query('SELECT name, balance FROM accounts WHERE id = ?', [account_id]);
    if (acc.length) accountName = acc[0].name;
  }

  // Construir mensaje de respuesta para Telegram
  const emoji = type === 'income' ? '📈' : '📉';
  const typeLabel = type === 'income' ? 'Ingreso' : 'Egreso';
  const formattedAmount = new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount);

  const replyMessage =
    `${emoji} *${typeLabel} registrado*\n\n` +
    `💰 Monto: $${formattedAmount}\n` +
    `📂 Categoría: ${category}\n` +
    `📝 Detalle: ${description}\n` +
    `🏦 Cuenta: ${accountName}\n` +
    `📅 Fecha: ${today}\n` +
    `🔖 ID: #${result.insertId}`;

  res.status(201).json({
    success: true,
    transaction_id: result.insertId,
    reply: replyMessage,
    data: {
      type,
      amount,
      category,
      description,
      account_id: account_id || null,
      date: today
    }
  });
}));

// ============================================================
// GET /api/webhook/status
// Health check para verificar que el webhook responde (N8N lo usa para probar la conexión)
// ============================================================
router.get('/status', asyncHandler(async (req, res) => {
  const [accounts] = await db.query('SELECT COUNT(*) AS count FROM accounts WHERE is_active = TRUE');
  const [transactions] = await db.query('SELECT COUNT(*) AS count FROM transactions');
  const [lastTx] = await db.query(
    'SELECT type, amount, category, date FROM transactions ORDER BY id DESC LIMIT 1'
  );
  res.json({
    success: true,
    status: 'ok',
    database: 'connected',
    stats: {
      active_accounts: accounts[0].count,
      total_transactions: transactions[0].count
    },
    last_transaction: lastTx[0] || null,
    timestamp: new Date()
  });
}));

// ============================================================
// GET /api/webhook/accounts
// Lista cuentas disponibles (para que N8N o el usuario elija account_id)
// ============================================================
router.get('/accounts', asyncHandler(async (req, res) => {
  const [rows] = await db.query(
    'SELECT id, name, type, balance, currency FROM accounts WHERE is_active = TRUE ORDER BY id'
  );
  res.json({ success: true, data: rows });
}));

module.exports = router;
