/**
 * FinanzasApp - Tests de Integración API
 * Ejecutar: node tests/api.test.js
 * Requiere: servidor corriendo en localhost:3001
 */

const BASE_URL = 'http://localhost:3001/api'
let passed = 0, failed = 0
let createdIds = {}

// ── Helpers HTTP
async function request(method, path, body) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json()
  return { status: res.status, data }
}
const get = (p) => request('GET', p)
const post = (p, b) => request('POST', p, b)
const put = (p, b) => request('PUT', p, b)
const del = (p) => request('DELETE', p)

// ── Test runner
async function test(name, fn) {
  try {
    await fn()
    console.log(`  \x1b[32m✅ ${name}\x1b[0m`)
    passed++
  } catch (e) {
    console.log(`  \x1b[31m❌ ${name}\x1b[0m`)
    console.log(`     → ${e.message}`)
    failed++
  }
}

function assert(condition, msg) {
  if (!condition) throw new Error(msg || 'Aserción fallida')
}

// ══════════════════════════════════════════
// TESTS
// ══════════════════════════════════════════
console.log('\n\x1b[36m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
console.log('  FinanzasApp - Tests de Integración API')
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\x1b[0m\n')

async function runTests() {

  // ── Health Check
  console.log('\x1b[33m🔍 Health Check\x1b[0m')
  await test('GET /health → status ok', async () => {
    const { status, data } = await get('/health')
    assert(status === 200, `Status: ${status}`)
    assert(data.status === 'ok', `Status field: ${data.status}`)
  })

  // ── Accounts
  console.log('\n\x1b[33m🏦 Cuentas (Accounts)\x1b[0m')
  await test('GET /accounts → lista de cuentas', async () => {
    const { status, data } = await get('/accounts')
    assert(status === 200, `Status: ${status}`)
    assert(data.success === true, 'success debe ser true')
    assert(Array.isArray(data.data), 'data debe ser array')
  })
  await test('POST /accounts → crear cuenta', async () => {
    const { status, data } = await post('/accounts', {
      name: 'Cuenta Test', type: 'checking', balance: 1000, currency: 'USD'
    })
    assert(status === 201, `Status: ${status}`)
    assert(data.success === true, 'success debe ser true')
    assert(data.data.id, 'ID debe existir')
    createdIds.account = data.data.id
  })
  await test('GET /accounts/:id → obtener por ID', async () => {
    const { status, data } = await get(`/accounts/${createdIds.account}`)
    assert(status === 200, `Status: ${status}`)
    assert(data.data.name === 'Cuenta Test', `Nombre: ${data.data.name}`)
  })
  await test('PUT /accounts/:id → actualizar cuenta', async () => {
    const { status, data } = await put(`/accounts/${createdIds.account}`, {
      name: 'Cuenta Actualizada', type: 'savings', balance: 2000, currency: 'USD'
    })
    assert(status === 200, `Status: ${status}`)
    assert(data.data.name === 'Cuenta Actualizada', `Nombre actualizado: ${data.data.name}`)
  })
  await test('GET /accounts/summary/totals → resumen', async () => {
    const { status, data } = await get('/accounts/summary/totals')
    assert(status === 200, `Status: ${status}`)
    assert('net_worth' in data.data, 'Debe incluir net_worth')
  })

  // ── Transactions
  console.log('\n\x1b[33m💳 Transacciones\x1b[0m')
  await test('GET /transactions → lista', async () => {
    const { status, data } = await get('/transactions')
    assert(status === 200, `Status: ${status}`)
    assert(Array.isArray(data.data), 'data debe ser array')
  })
  await test('POST /transactions → crear transacción', async () => {
    const { status, data } = await post('/transactions', {
      account_id: createdIds.account,
      type: 'income', amount: 500,
      category: 'Salario', description: 'Test pago',
      date: new Date().toISOString().split('T')[0]
    })
    assert(status === 201, `Status: ${status}`)
    assert(data.data.amount == 500, `Monto: ${data.data.amount}`)
    createdIds.transaction = data.data.id
  })
  await test('GET /transactions?type=income → filtrar por tipo', async () => {
    const { status, data } = await get('/transactions?type=income')
    assert(status === 200, `Status: ${status}`)
    if (data.data.length > 0) {
      assert(data.data.every(t => t.type === 'income'), 'Todos deben ser income')
    }
  })
  await test('GET /transactions/categories/list → categorías', async () => {
    const { status, data } = await get('/transactions/categories/list')
    assert(status === 200, `Status: ${status}`)
    assert(data.data.expenses.length > 0, 'Debe haber categorías de gastos')
  })
  await test('GET /transactions/summary/monthly → resumen mensual', async () => {
    const { status, data } = await get('/transactions/summary/monthly')
    assert(status === 200, `Status: ${status}`)
    assert(Array.isArray(data.data), 'data debe ser array')
  })

  // ── Loans
  console.log('\n\x1b[33m📋 Préstamos\x1b[0m')
  await test('POST /loans → crear préstamo (calcula PMT)', async () => {
    const { status, data } = await post('/loans', {
      name: 'Préstamo Test', type: 'personal',
      principal: 10000, interest_rate: 12, term_months: 24,
      start_date: new Date().toISOString().split('T')[0]
    })
    assert(status === 201, `Status: ${status}`)
    assert(data.data.monthly_payment > 0, `PMT calculado: ${data.data.monthly_payment}`)
    assert(Math.abs(data.data.monthly_payment - 470.73) < 1, `PMT debe ser ~$470.73, obtenido: ${data.data.monthly_payment}`)
    createdIds.loan = data.data.id
  })
  await test('GET /loans → lista con progreso', async () => {
    const { status, data } = await get('/loans')
    assert(status === 200, `Status: ${status}`)
    assert(Array.isArray(data.data), 'data debe ser array')
  })
  await test('GET /loans/:id → detalle con tabla amortización', async () => {
    const { status, data } = await get(`/loans/${createdIds.loan}`)
    assert(status === 200, `Status: ${status}`)
    assert(Array.isArray(data.data.amortization_table), 'Tabla de amortización debe existir')
    assert(data.data.amortization_table.length > 0, 'Tabla no debe estar vacía')
  })
  await test('GET /loans/summary/stats → estadísticas', async () => {
    const { status, data } = await get('/loans/summary/stats')
    assert(status === 200, `Status: ${status}`)
    assert('total_debt' in data.data, 'Debe incluir total_debt')
  })

  // ── Investments
  console.log('\n\x1b[33m📈 Inversiones\x1b[0m')
  await test('POST /investments → crear inversión', async () => {
    const { status, data } = await post('/investments', {
      name: 'AAPL Test', type: 'stocks', symbol: 'AAPL',
      amount_invested: 1500, current_value: 1850,
      purchase_date: '2024-01-01', platform: 'Test'
    })
    assert(status === 201, `Status: ${status}`)
    createdIds.investment = data.data.id
  })
  await test('GET /investments → lista con ROI', async () => {
    const { status, data } = await get('/investments')
    assert(status === 200, `Status: ${status}`)
    if (data.data.length > 0) assert('roi_pct' in data.data[0], 'Debe incluir roi_pct')
  })
  await test('GET /investments/summary/portfolio → portafolio', async () => {
    const { status, data } = await get('/investments/summary/portfolio')
    assert(status === 200, `Status: ${status}`)
    assert('total_invested' in data.data, 'Debe incluir total_invested')
    assert('roi_pct' in data.data, 'Debe incluir roi_pct')
  })

  // ── Savings
  console.log('\n\x1b[33m🐷 Metas de Ahorro\x1b[0m')
  await test('POST /savings → crear meta', async () => {
    const { status, data } = await post('/savings', {
      name: 'Meta Test', target_amount: 5000, current_amount: 500,
      priority: 'medium', color: '#0e9f6e'
    })
    assert(status === 201, `Status: ${status}`)
    createdIds.saving = data.data.id
  })
  await test('GET /savings → lista con progreso', async () => {
    const { status, data } = await get('/savings')
    assert(status === 200, `Status: ${status}`)
    if (data.data.length > 0) assert('progress_pct' in data.data[0], 'Debe incluir progress_pct')
  })
  await test('POST /savings/:id/contributions → aporte', async () => {
    const { status, data } = await post(`/savings/${createdIds.saving}/contributions`, {
      amount: 200, date: new Date().toISOString().split('T')[0], notes: 'Aporte test'
    })
    assert(status === 201, `Status: ${status}`)
    assert(data.data.current_amount >= 700, `Monto actual: ${data.data.current_amount}`)
  })

  // ── Reports
  console.log('\n\x1b[33m📊 Reportes\x1b[0m')
  await test('GET /reports/summary → resumen financiero', async () => {
    const { status, data } = await get('/reports/summary')
    assert(status === 200, `Status: ${status}`)
    assert('net_worth' in data.data, 'Debe incluir net_worth')
    assert('monthly_income' in data.data, 'Debe incluir monthly_income')
  })
  await test('GET /reports/monthly → datos mensuales', async () => {
    const { status, data } = await get('/reports/monthly?months=6')
    assert(status === 200, `Status: ${status}`)
    assert(Array.isArray(data.data), 'data debe ser array')
  })
  await test('GET /reports/categories → gastos por categoría', async () => {
    const { status, data } = await get('/reports/categories')
    assert(status === 200, `Status: ${status}`)
    assert(Array.isArray(data.data), 'data debe ser array')
  })

  // ── Calculators
  console.log('\n\x1b[33m🧮 Calculadoras\x1b[0m')
  await test('POST /calculators/loan → cálculo de préstamo', async () => {
    const { status, data } = await post('/calculators/loan', {
      principal: 10000, annual_rate: 12, term_months: 24
    })
    assert(status === 200, `Status: ${status}`)
    assert(Math.abs(data.data.monthly_payment - 470.73) < 1, `PMT: ${data.data.monthly_payment}`)
    assert(Array.isArray(data.data.amortization_table), 'Tabla de amortización requerida')
  })
  await test('POST /calculators/compound-interest → interés compuesto', async () => {
    const { status, data } = await post('/calculators/compound-interest', {
      principal: 1000, annual_rate: 10, years: 5, compound_frequency: 'annually', monthly_contribution: 0
    })
    assert(status === 200, `Status: ${status}`)
    assert(Math.abs(data.data.final_amount - 1610.51) < 2, `Valor final: ${data.data.final_amount}`)
  })
  await test('POST /calculators/investment-projection → proyección', async () => {
    const { status, data } = await post('/calculators/investment-projection', {
      initial_amount: 10000, monthly_contribution: 0, annual_return: 10, years: 10, inflation_rate: 3
    })
    assert(status === 200, `Status: ${status}`)
    assert(data.data.projected_value > 10000, 'Valor proyectado debe ser mayor al inicial')
    assert(data.data.real_value < data.data.projected_value, 'Valor real debe ser < nominal')
  })
  await test('POST /calculators/roi → cálculo ROI', async () => {
    const { status, data } = await post('/calculators/roi', {
      initial_investment: 1000, final_value: 1500, years: 3
    })
    assert(status === 200, `Status: ${status}`)
    assert(Math.abs(data.data.total_roi_pct - 50) < 0.1, `ROI: ${data.data.total_roi_pct}%`)
  })
  await test('POST /calculators/savings-goal → meta de ahorro', async () => {
    const { status, data } = await post('/calculators/savings-goal', {
      target_amount: 10000, current_savings: 0, monthly_contribution: 500, annual_rate: 0
    })
    assert(status === 200, `Status: ${status}`)
    assert(data.data.months_to_reach === 20, `Meses: ${data.data.months_to_reach}, esperado: 20`)
  })

  // ── Cleanup
  console.log('\n\x1b[33m🧹 Limpieza de datos de prueba\x1b[0m')
  if (createdIds.transaction) await test('DELETE /transactions/:id', async () => {
    const { status } = await del(`/transactions/${createdIds.transaction}`)
    assert(status === 200, `Status: ${status}`)
  })
  if (createdIds.account) await test('DELETE /accounts/:id', async () => {
    const { status } = await del(`/accounts/${createdIds.account}`)
    assert(status === 200, `Status: ${status}`)
  })
  if (createdIds.loan) await test('DELETE /loans/:id', async () => {
    const { status } = await del(`/loans/${createdIds.loan}`)
    assert(status === 200, `Status: ${status}`)
  })
  if (createdIds.investment) await test('DELETE /investments/:id', async () => {
    const { status } = await del(`/investments/${createdIds.investment}`)
    assert(status === 200, `Status: ${status}`)
  })
  if (createdIds.saving) await test('DELETE /savings/:id', async () => {
    const { status } = await del(`/savings/${createdIds.saving}`)
    assert(status === 200, `Status: ${status}`)
  })

  // ── Resumen
  const total = passed + failed
  console.log('\n\x1b[36m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\x1b[0m')
  console.log(`\n  Resultados: \x1b[32m${passed} pasaron\x1b[0m, \x1b[31m${failed} fallaron\x1b[0m de ${total} tests`)
  if (failed === 0) {
    console.log('\x1b[32m  ✅ Todos los tests pasaron!\x1b[0m')
  } else {
    console.log('\x1b[31m  ⚠️  Algunos tests fallaron.\x1b[0m')
    process.exit(1)
  }
  console.log()
}

runTests().catch(err => {
  console.error('\x1b[31m\n  Error ejecutando tests:', err.message, '\x1b[0m')
  console.error('  ¿Está el servidor corriendo en http://localhost:3001?\n')
  process.exit(1)
})
