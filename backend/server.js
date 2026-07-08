const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Seguridad (cabeceras HTTP) y logging de peticiones, antes del resto de middleware
app.use(helmet());
app.use(morgan('dev'));

// Allowed origins: frontend + N8N (localhost:5678 by default)
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'http://localhost:5678',  // N8N default port
  'http://127.0.0.1:5678'
];

// CORS: strict for general routes, open for /api/webhook
app.use('/api/webhook', cors({ origin: '*' }));
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error(`CORS bloqueado para origen: ${origin}`));
  },
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/accounts', require('./routes/accounts'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/loans', require('./routes/loans'));
app.use('/api/investments', require('./routes/investments'));
app.use('/api/savings', require('./routes/savings'));
app.use('/api/budget', require('./routes/budget'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/calculators', require('./routes/calculators'));

// Webhook N8N / Telegram
app.use('/api/webhook', require('./routes/webhook'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date(), version: '1.0.0' });
});

// Error handlers
const { errorHandler, notFound } = require('./middleware/errorHandler');
app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log('');
  console.log('  💰 FinanzasApp API');
  console.log(`  🚀 Servidor: http://localhost:${PORT}`);
  console.log(`  📊 Entorno: ${process.env.NODE_ENV || 'development'}`);
  console.log('');
});

module.exports = app;
