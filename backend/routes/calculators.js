const express = require('express');
const router = express.Router();

// POST /api/calculators/loan
router.post('/loan', (req, res) => {
  const { principal, annual_rate, term_months } = req.body;
  const P = parseFloat(principal);
  const n = parseInt(term_months);
  const r = parseFloat(annual_rate) / 100 / 12;

  if (!P || !n || annual_rate === undefined)
    return res.status(400).json({ success: false, error: 'Faltan parámetros' });

  const monthly_payment = r === 0 ? P / n : P * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const total_payment = monthly_payment * n;
  const total_interest = total_payment - P;

  // Tabla de amortización (primeras 24 filas)
  let balance = P;
  const amortization = [];
  for (let i = 1; i <= Math.min(n, 24); i++) {
    const interest = balance * r;
    const principalPaid = monthly_payment - interest;
    balance = Math.max(0, balance - principalPaid);
    amortization.push({
      month: i,
      payment: +monthly_payment.toFixed(2),
      principal: +principalPaid.toFixed(2),
      interest: +interest.toFixed(2),
      balance: +balance.toFixed(2)
    });
  }

  res.json({
    success: true,
    data: {
      monthly_payment: +monthly_payment.toFixed(2),
      total_payment: +total_payment.toFixed(2),
      total_interest: +total_interest.toFixed(2),
      amortization_table: amortization
    }
  });
});

// POST /api/calculators/compound-interest
router.post('/compound-interest', (req, res) => {
  const { principal, annual_rate, years, compound_frequency = 'monthly', monthly_contribution = 0 } = req.body;
  const P = parseFloat(principal);
  const r = parseFloat(annual_rate) / 100;
  const t = parseInt(years);
  const PMT = parseFloat(monthly_contribution);

  const freqMap = { monthly: 12, quarterly: 4, annually: 1 };
  const n = freqMap[compound_frequency] || 12;

  const final_amount = P * Math.pow(1 + r / n, n * t)
    + PMT * (Math.pow(1 + r / n, n * t) - 1) / (r / n) * (1 + r / n);
  const total_invested = P + PMT * 12 * t;
  const total_interest = final_amount - total_invested;

  const yearly = [];
  for (let y = 1; y <= t; y++) {
    const val = P * Math.pow(1 + r / n, n * y)
      + (r > 0 ? PMT * (Math.pow(1 + r / n, n * y) - 1) / (r / n) * (1 + r / n) : PMT * 12 * y);
    yearly.push({ year: y, value: +val.toFixed(2), invested: +(P + PMT * 12 * y).toFixed(2) });
  }

  res.json({
    success: true,
    data: {
      final_amount: +final_amount.toFixed(2),
      total_invested: +total_invested.toFixed(2),
      total_interest: +total_interest.toFixed(2),
      yearly_breakdown: yearly
    }
  });
});

// POST /api/calculators/investment-projection
router.post('/investment-projection', (req, res) => {
  const { initial_amount, monthly_contribution = 0, annual_return, years, inflation_rate = 3 } = req.body;
  const P = parseFloat(initial_amount);
  const PMT = parseFloat(monthly_contribution);
  const r = parseFloat(annual_return) / 100 / 12;
  const inf = parseFloat(inflation_rate) / 100;
  const n = parseInt(years) * 12;

  const projected = P * Math.pow(1 + r, n)
    + (r > 0 ? PMT * (Math.pow(1 + r, n) - 1) / r : PMT * n);
  const total_invested = P + PMT * n;
  const inflationFactor = Math.pow(1 + inf, years);
  const real_value = projected / inflationFactor;

  const yearly = [];
  for (let y = 1; y <= years; y++) {
    const months = y * 12;
    const nominal = P * Math.pow(1 + r, months)
      + (r > 0 ? PMT * (Math.pow(1 + r, months) - 1) / r : PMT * months);
    const real = nominal / Math.pow(1 + inf, y);
    yearly.push({ year: y, nominal: +nominal.toFixed(2), real: +real.toFixed(2), invested: +(P + PMT * months).toFixed(2) });
  }

  res.json({
    success: true,
    data: {
      projected_value: +projected.toFixed(2),
      real_value: +real_value.toFixed(2),
      total_invested: +total_invested.toFixed(2),
      total_return: +(projected - total_invested).toFixed(2),
      total_return_pct: +((projected - total_invested) / total_invested * 100).toFixed(2),
      yearly_data: yearly
    }
  });
});

// POST /api/calculators/savings-goal
router.post('/savings-goal', (req, res) => {
  const { target_amount, current_savings, monthly_contribution, annual_rate, deadline_months } = req.body;
  const target = parseFloat(target_amount);
  const current = parseFloat(current_savings) || 0;
  const pmt = parseFloat(monthly_contribution) || 0;
  const r = parseFloat(annual_rate) / 100 / 12;
  const needed = target - current;

  if (needed <= 0) return res.json({ success: true, data: { months_to_reach: 0, message: 'Meta ya alcanzada' } });

  let months = 0;
  let balance = current;
  while (balance < target && months < 1200) {
    balance = balance * (1 + r) + pmt;
    months++;
  }

  const estimated_date = new Date();
  estimated_date.setMonth(estimated_date.getMonth() + months);

  const monthly_needed = r > 0
    ? needed * r / (Math.pow(1 + r, deadline_months || months) - 1)
    : needed / (deadline_months || months);

  res.json({
    success: true,
    data: {
      months_to_reach: months,
      estimated_date: estimated_date.toISOString().split('T')[0],
      monthly_needed: +monthly_needed.toFixed(2),
      total_contributions: +(pmt * months).toFixed(2),
      interest_earned: +(balance - current - pmt * months).toFixed(2)
    }
  });
});

// POST /api/calculators/inflation-adjustment
router.post('/inflation-adjustment', (req, res) => {
  const { amount, inflation_rate, years } = req.body;
  const A = parseFloat(amount);
  const inf = parseFloat(inflation_rate) / 100;
  const t = parseInt(years);

  const future_value = A * Math.pow(1 + inf, t);
  const present_value_equivalent = A / Math.pow(1 + inf, t);
  const loss_pct = ((1 - 1 / Math.pow(1 + inf, t)) * 100).toFixed(2);

  res.json({
    success: true,
    data: {
      future_value: +future_value.toFixed(2),
      present_value_equivalent: +present_value_equivalent.toFixed(2),
      purchasing_power_loss_pct: +loss_pct,
      original_amount: A,
      years: t,
      inflation_rate: inflation_rate
    }
  });
});

// POST /api/calculators/roi
router.post('/roi', (req, res) => {
  const { initial_investment, final_value, years } = req.body;
  const initial = parseFloat(initial_investment);
  const final = parseFloat(final_value);
  const t = parseFloat(years) || 1;

  const total_gain = final - initial;
  const total_roi_pct = (total_gain / initial * 100).toFixed(2);
  const cagr = (Math.pow(final / initial, 1 / t) - 1) * 100;
  const annualized_roi = ((Math.pow(1 + total_gain / initial, 1 / t) - 1) * 100).toFixed(2);

  res.json({
    success: true,
    data: {
      total_roi_pct: +total_roi_pct,
      annualized_roi_pct: +annualized_roi,
      total_gain: +total_gain.toFixed(2),
      cagr: +cagr.toFixed(2),
      initial_investment: initial,
      final_value: final
    }
  });
});

module.exports = router;
