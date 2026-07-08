/**
 * FinanzasApp - Tests Unitarios de Calculadoras Financieras
 * Ejecutar: node tests/calculators.test.js
 * No requiere servidor ni dependencias externas
 */

let passed = 0, failed = 0

function test(name, fn) {
  try {
    fn()
    console.log(`  \x1b[32m✅ ${name}\x1b[0m`)
    passed++
  } catch (e) {
    console.log(`  \x1b[31m❌ ${name}\x1b[0m`)
    console.log(`     → ${e.message}`)
    failed++
  }
}

function assert(condition, msg) {
  if (!condition) throw new Error(msg)
}

function approxEqual(a, b, tolerance = 0.01) {
  return Math.abs(a - b) <= tolerance
}

// ──────────────────────────────────────────────
// Funciones a probar (reimplementación local)
// ──────────────────────────────────────────────

function calcPMT(principal, annualRate, months) {
  if (annualRate === 0) return principal / months
  const r = annualRate / 100 / 12
  return principal * (r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1)
}

function calcCompound(principal, annualRate, years, n = 12, monthlyContribution = 0) {
  const r = annualRate / 100
  const pmt = monthlyContribution
  return principal * Math.pow(1 + r / n, n * years)
    + (r > 0 ? pmt * (Math.pow(1 + r / n, n * years) - 1) / (r / n) * (1 + r / n) : pmt * 12 * years)
}

function calcROI(initial, final, years) {
  const totalROI = (final - initial) / initial * 100
  const cagr = (Math.pow(final / initial, 1 / years) - 1) * 100
  return { totalROI, cagr }
}

function calcInflation(amount, rate, years) {
  const future = amount * Math.pow(1 + rate / 100, years)
  const presentEquiv = amount / Math.pow(1 + rate / 100, years)
  const lossP = (1 - 1 / Math.pow(1 + rate / 100, years)) * 100
  return { future, presentEquiv, lossP }
}

function calcSavingsMonths(target, current, monthly, annualRate) {
  const r = annualRate / 100 / 12
  let balance = current
  let months = 0
  while (balance < target && months < 1200) {
    balance = balance * (1 + r) + monthly
    months++
  }
  return months
}

// ──────────────────────────────────────────────
// TESTS
// ──────────────────────────────────────────────

console.log('\n\x1b[36m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
console.log('  FinanzasApp - Tests de Calculadoras')
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\x1b[0m\n')

// ── PMT (cuota de préstamo)
console.log('\x1b[33m📋 Calculadora de Préstamo (PMT)\x1b[0m')
test('$10,000 al 12% anual por 24 meses → ~$470.73/mes', () => {
  const pmt = calcPMT(10000, 12, 24)
  assert(approxEqual(pmt, 470.73, 0.5), `Obtenido: $${pmt.toFixed(2)}, esperado: $470.73`)
})
test('$50,000 al 8% por 60 meses → ~$1,013.82/mes', () => {
  const pmt = calcPMT(50000, 8, 60)
  assert(approxEqual(pmt, 1013.82, 1.0), `Obtenido: $${pmt.toFixed(2)}, esperado: ~$1,013.82`)
})
test('Tasa 0% → capital / plazo', () => {
  const pmt = calcPMT(12000, 0, 12)
  assert(approxEqual(pmt, 1000, 0.01), `Obtenido: $${pmt.toFixed(2)}, esperado: $1,000.00`)
})
test('Cuota siempre > 0 con tasa positiva', () => {
  const pmt = calcPMT(5000, 15, 36)
  assert(pmt > 0, `PMT debe ser positivo, obtenido: ${pmt}`)
})

// ── Interés Compuesto
console.log('\n\x1b[33m📈 Interés Compuesto\x1b[0m')
test('$1,000 al 10% anual por 5 años (cap anual) → ~$1,610.51', () => {
  const result = calcCompound(1000, 10, 5, 1, 0)
  assert(approxEqual(result, 1610.51, 1.0), `Obtenido: $${result.toFixed(2)}, esperado: ~$1,610.51`)
})
test('$0 inicial + $100/mes al 8% anual por 10 años → ~$18,294', () => {
  const result = calcCompound(0, 8, 10, 12, 100)
  assert(approxEqual(result, 18294, 200), `Obtenido: $${result.toFixed(2)}, esperado: ~$18,294`)
})
test('Valor final > capital inicial (tasa positiva)', () => {
  const result = calcCompound(10000, 7, 20, 12, 0)
  assert(result > 10000, `Valor final ${result.toFixed(2)} debe ser mayor que $10,000`)
})
test('Más años = más valor (mismos parámetros)', () => {
  const r10 = calcCompound(5000, 6, 10, 12, 0)
  const r20 = calcCompound(5000, 6, 20, 12, 0)
  assert(r20 > r10, `20 años ($${r20.toFixed(2)}) debe ser > 10 años ($${r10.toFixed(2)})`)
})

// ── ROI
console.log('\n\x1b[33m🎯 Calculadora ROI\x1b[0m')
test('$1,000 → $1,500 en 3 años: ROI=50%, CAGR≈14.47%', () => {
  const { totalROI, cagr } = calcROI(1000, 1500, 3)
  assert(approxEqual(totalROI, 50, 0.1), `ROI total: ${totalROI.toFixed(2)}%, esperado: 50%`)
  assert(approxEqual(cagr, 14.47, 0.1), `CAGR: ${cagr.toFixed(2)}%, esperado: ~14.47%`)
})
test('Pérdida: $1,000 → $800 en 2 años: ROI=-20%', () => {
  const { totalROI } = calcROI(1000, 800, 2)
  assert(approxEqual(totalROI, -20, 0.1), `ROI: ${totalROI.toFixed(2)}%, esperado: -20%`)
})
test('Sin cambio: $1,000 → $1,000 en 5 años: ROI=0%', () => {
  const { totalROI } = calcROI(1000, 1000, 5)
  assert(approxEqual(totalROI, 0, 0.01), `ROI: ${totalROI.toFixed(2)}%, esperado: 0%`)
})

// ── Inflación
console.log('\n\x1b[33m💸 Ajuste por Inflación\x1b[0m')
test('$1,000 al 3% en 10 años → poder adquisitivo ~$744.09', () => {
  const { presentEquiv } = calcInflation(1000, 3, 10)
  assert(approxEqual(presentEquiv, 744.09, 1.0), `Obtenido: $${presentEquiv.toFixed(2)}, esperado: ~$744.09`)
})
test('Inflación 0% = sin pérdida de poder adquisitivo', () => {
  const { lossP } = calcInflation(1000, 0, 10)
  assert(approxEqual(lossP, 0, 0.01), `Pérdida: ${lossP.toFixed(2)}%, esperado: 0%`)
})
test('Más inflación = mayor pérdida de poder adquisitivo', () => {
  const { lossP: loss3 } = calcInflation(1000, 3, 10)
  const { lossP: loss5 } = calcInflation(1000, 5, 10)
  assert(loss5 > loss3, `Inflación 5% (${loss5.toFixed(1)}%) debe tener mayor pérdida que 3% (${loss3.toFixed(1)}%)`)
})

// ── Meta de Ahorro
console.log('\n\x1b[33m🐷 Meta de Ahorro\x1b[0m')
test('Meta $10,000 desde $0 con $500/mes sin interés → 20 meses', () => {
  const months = calcSavingsMonths(10000, 0, 500, 0)
  assert(months === 20, `Obtenido: ${months} meses, esperado: 20`)
})
test('Interés positivo reduce el tiempo necesario', () => {
  const m0 = calcSavingsMonths(10000, 0, 300, 0)
  const m5 = calcSavingsMonths(10000, 0, 300, 5)
  assert(m5 <= m0, `Con interés (${m5} meses) debe ser <= sin interés (${m0} meses)`)
})
test('Meta ya alcanzada → 0 meses', () => {
  const months = calcSavingsMonths(5000, 6000, 0, 0)
  assert(months === 0, `Obtenido: ${months} meses, esperado: 0`)
})

// ── Resumen
console.log('\n\x1b[36m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\x1b[0m')
const total = passed + failed
console.log(`\n  Resultados: \x1b[32m${passed} pasaron\x1b[0m, \x1b[31m${failed} fallaron\x1b[0m de ${total} tests`)
if (failed === 0) {
  console.log('\x1b[32m  ✅ Todos los tests pasaron correctamente!\x1b[0m')
} else {
  console.log('\x1b[31m  ⚠️  Algunos tests fallaron. Revisa las fórmulas.\x1b[0m')
}
console.log()
