-- ============================================
-- FinanzasApp - Schema de Base de Datos MySQL
-- ============================================

CREATE DATABASE IF NOT EXISTS finanzas_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE finanzas_db;

-- ============================================
-- TABLA: Cuentas bancarias
-- ============================================
CREATE TABLE IF NOT EXISTS accounts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  type ENUM('checking','savings','credit','cash','investment') DEFAULT 'checking',
  balance DECIMAL(15,2) DEFAULT 0.00,
  currency VARCHAR(3) DEFAULT 'USD',
  institution VARCHAR(100),
  color VARCHAR(7) DEFAULT '#1a56db',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- TABLA: Transacciones
-- ============================================
CREATE TABLE IF NOT EXISTS transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  account_id INT,
  type ENUM('income','expense','transfer') NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  category VARCHAR(50),
  subcategory VARCHAR(50),
  description VARCHAR(255),
  notes TEXT,
  date DATE NOT NULL,
  is_recurring BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL
);

-- ============================================
-- TABLA: Préstamos
-- ============================================
CREATE TABLE IF NOT EXISTS loans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  type ENUM('personal','mortgage','auto','credit_card','student','business','other') DEFAULT 'personal',
  principal DECIMAL(15,2) NOT NULL,
  interest_rate DECIMAL(5,2) NOT NULL,
  term_months INT NOT NULL,
  start_date DATE NOT NULL,
  monthly_payment DECIMAL(15,2),
  remaining_balance DECIMAL(15,2),
  total_paid DECIMAL(15,2) DEFAULT 0.00,
  lender VARCHAR(100),
  notes TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- TABLA: Pagos de préstamos
-- ============================================
CREATE TABLE IF NOT EXISTS loan_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  loan_id INT NOT NULL,
  payment_date DATE NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  principal_paid DECIMAL(15,2),
  interest_paid DECIMAL(15,2),
  balance_after DECIMAL(15,2),
  notes VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (loan_id) REFERENCES loans(id) ON DELETE CASCADE
);

-- ============================================
-- TABLA: Inversiones
-- ============================================
CREATE TABLE IF NOT EXISTS investments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  type ENUM('stocks','bonds','crypto','funds','real_estate','forex','commodities','other') DEFAULT 'stocks',
  symbol VARCHAR(20),
  quantity DECIMAL(15,6),
  purchase_price DECIMAL(15,4),
  current_price DECIMAL(15,4),
  amount_invested DECIMAL(15,2) NOT NULL,
  current_value DECIMAL(15,2),
  purchase_date DATE NOT NULL,
  platform VARCHAR(100),
  notes TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- TABLA: Metas de ahorro
-- ============================================
CREATE TABLE IF NOT EXISTS savings_goals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  target_amount DECIMAL(15,2) NOT NULL,
  current_amount DECIMAL(15,2) DEFAULT 0.00,
  deadline DATE,
  priority ENUM('high','medium','low') DEFAULT 'medium',
  category VARCHAR(50),
  color VARCHAR(7) DEFAULT '#0e9f6e',
  icon VARCHAR(50) DEFAULT '🎯',
  is_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- TABLA: Aportes a metas de ahorro
-- ============================================
CREATE TABLE IF NOT EXISTS savings_contributions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  goal_id INT NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  date DATE NOT NULL,
  notes VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (goal_id) REFERENCES savings_goals(id) ON DELETE CASCADE
);

-- ============================================
-- TABLA: Categorías de presupuesto
-- ============================================
CREATE TABLE IF NOT EXISTS budget_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  type ENUM('income','expense') DEFAULT 'expense',
  monthly_limit DECIMAL(15,2),
  color VARCHAR(7) DEFAULT '#1a56db',
  icon VARCHAR(50),
  month INT NOT NULL,
  year INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- DATOS DE EJEMPLO
-- ============================================
INSERT INTO accounts (name, type, balance, currency, institution, color) VALUES
('Cuenta Corriente Principal', 'checking', 5250.00, 'USD', 'Banco Nacional', '#1a56db'),
('Cuenta de Ahorros', 'savings', 12800.00, 'USD', 'Banco Nacional', '#0e9f6e'),
('Tarjeta de Crédito Visa', 'credit', -2340.00, 'USD', 'Visa Bank', '#f05252'),
('Efectivo', 'cash', 450.00, 'USD', NULL, '#ff5a1f');

INSERT INTO transactions (account_id, type, amount, category, description, date) VALUES
(1, 'income', 3500.00, 'Salario', 'Salario mensual', DATE_SUB(CURDATE(), INTERVAL 5 DAY)),
(1, 'expense', 850.00, 'Vivienda', 'Renta mensual', DATE_SUB(CURDATE(), INTERVAL 4 DAY)),
(1, 'expense', 120.00, 'Alimentación', 'Supermercado semanal', DATE_SUB(CURDATE(), INTERVAL 3 DAY)),
(1, 'expense', 45.00, 'Transporte', 'Gasolina', DATE_SUB(CURDATE(), INTERVAL 2 DAY)),
(2, 'income', 200.00, 'Intereses', 'Interés cuenta de ahorros', DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(1, 'expense', 65.00, 'Servicios', 'Internet y teléfono', CURDATE()),
(1, 'expense', 38.00, 'Entretenimiento', 'Streaming y apps', DATE_SUB(CURDATE(), INTERVAL 7 DAY)),
(4, 'expense', 22.00, 'Alimentación', 'Restaurante', DATE_SUB(CURDATE(), INTERVAL 6 DAY));

INSERT INTO savings_goals (name, description, target_amount, current_amount, deadline, priority, color, icon) VALUES
('Fondo de Emergencia', 'Reserva equivalente a 6 meses de gastos', 15000.00, 8500.00, NULL, 'high', '#0e9f6e', '🛡️'),
('Vacaciones 2026', 'Viaje a Europa en verano', 3000.00, 800.00, '2026-07-01', 'medium', '#7e3af2', '✈️'),
('Auto Nuevo', 'Reemplazo del vehículo actual', 20000.00, 4200.00, '2027-01-01', 'low', '#1a56db', '🚗');

INSERT INTO investments (name, type, symbol, quantity, purchase_price, current_price, amount_invested, current_value, purchase_date, platform) VALUES
('Apple Inc.', 'stocks', 'AAPL', 10.000000, 150.0000, 185.0000, 1500.00, 1850.00, '2024-01-15', 'TD Ameritrade'),
('Bitcoin', 'crypto', 'BTC', 0.050000, 35000.0000, 68000.0000, 1750.00, 3400.00, '2024-03-01', 'Coinbase'),
('S&P 500 ETF', 'funds', 'SPY', 5.000000, 420.0000, 510.0000, 2100.00, 2550.00, '2023-10-01', 'Fidelity');
