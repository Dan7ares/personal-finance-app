import { useState } from 'react'
import { BarChart, Bar, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { calculatorsAPI } from '../services/api'
import toast from 'react-hot-toast'

const fmt = (n) => new Intl.NumberFormat('es-US', { style: 'currency', currency: 'USD' }).format(n || 0)
const fmtPct = (n) => `${(+n || 0).toFixed(2)}%`

// ── Calculadora local (fallback si no hay API)
function localPMT(P, r, n) {
  const mr = r / 100 / 12
  if (mr === 0) return P / n
  return P * (mr * Math.pow(1 + mr, n)) / (Math.pow(1 + mr, n) - 1)
}

function LoanCalc() {
  const [f, setF] = useState({ principal: 10000, annual_rate: 12, term_months: 24 })
  const [result, setResult] = useState(null)

  const calc = async () => {
    try {
      const res = await calculatorsAPI.calculateLoan(f)
      setResult(res.data)
    } catch {
      // fallback local
      const pmt = localPMT(+f.principal, +f.annual_rate, +f.term_months)
      const total = pmt * f.term_months
      const interest = total - f.principal
      const table = []
      let bal = +f.principal
      const mr = f.annual_rate / 100 / 12
      for (let i = 1; i <= Math.min(f.term_months, 24); i++) {
        const int = bal * mr; const prin = pmt - int
        bal = Math.max(0, bal - prin)
        table.push({ month: i, payment: +pmt.toFixed(2), principal: +prin.toFixed(2), interest: +int.toFixed(2), balance: +bal.toFixed(2) })
      }
      setResult({ monthly_payment: +pmt.toFixed(2), total_payment: +total.toFixed(2), total_interest: +interest.toFixed(2), amortization_table: table })
    }
  }

  const pieData = result ? [{ name: 'Capital', value: +f.principal }, { name: 'Intereses', value: result.total_interest }] : []

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
      <div className="card">
        <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Parámetros del Préstamo</h3>
        <div className="form-group"><label className="label">Capital ($)</label>
          <input className="input-field" type="number" value={f.principal} onChange={e => setF({ ...f, principal: e.target.value })} />
        </div>
        <div className="form-group"><label className="label">Tasa Anual (%)</label>
          <input className="input-field" type="number" step="0.1" value={f.annual_rate} onChange={e => setF({ ...f, annual_rate: e.target.value })} />
        </div>
        <div className="form-group"><label className="label">Plazo (meses)</label>
          <input className="input-field" type="number" value={f.term_months} onChange={e => setF({ ...f, term_months: e.target.value })} />
        </div>
        <button className="btn-primary" style={{ width: '100%' }} onClick={calc}>Calcular</button>

        {result && (
          <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {[
              { label: 'Cuota Mensual', value: fmt(result.monthly_payment), color: '#1a56db', big: true },
              { label: 'Total a Pagar', value: fmt(result.total_payment), color: '#111827' },
              { label: 'Total Intereses', value: fmt(result.total_interest), color: '#dc2626' },
            ].map((r, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: '#f9fafb', borderRadius: '0.375rem' }}>
                <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>{r.label}</span>
                <span style={{ fontWeight: r.big ? 700 : 600, color: r.color, fontSize: r.big ? '1.125rem' : '0.875rem' }}>{r.value}</span>
              </div>
            ))}
            <ResponsiveContainer width="100%" height={180}>
              <PieChart><Pie data={pieData} dataKey="value" cx="50%" cy="50%" outerRadius={70} label={({ name, percent }) => `${name} ${(percent*100).toFixed(0)}%`}>
                <Cell fill="#1a56db" /><Cell fill="#f05252" />
              </Pie><Tooltip formatter={v => fmt(v)} /></PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
      {result && (
        <div className="card" style={{ maxHeight: '600px', overflowY: 'auto' }}>
          <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Tabla de Amortización</h3>
          <table className="table">
            <thead><tr><th>Mes</th><th>Cuota</th><th>Capital</th><th>Interés</th><th>Saldo</th></tr></thead>
            <tbody>
              {result.amortization_table?.map(row => (
                <tr key={row.month}>
                  <td>{row.month}</td><td>{fmt(row.payment)}</td>
                  <td style={{ color: '#059669' }}>{fmt(row.principal)}</td>
                  <td style={{ color: '#dc2626' }}>{fmt(row.interest)}</td>
                  <td>{fmt(row.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function CompoundCalc() {
  const [f, setF] = useState({ principal: 5000, annual_rate: 8, years: 10, compound_frequency: 'monthly', monthly_contribution: 200 })
  const [result, setResult] = useState(null)

  const calc = async () => {
    try {
      const res = await calculatorsAPI.calculateCompoundInterest(f)
      setResult(res.data)
    } catch {
      const P = +f.principal, r = +f.annual_rate / 100, t = +f.years, n = f.compound_frequency === 'monthly' ? 12 : f.compound_frequency === 'quarterly' ? 4 : 1, PMT = +f.monthly_contribution
      const fin = P * Math.pow(1 + r/n, n*t) + (r > 0 ? PMT * (Math.pow(1+r/n, n*t) - 1) / (r/n) * (1+r/n) : PMT * 12 * t)
      const invested = P + PMT * 12 * t
      const yearly = Array.from({ length: t }, (_, i) => {
        const y = i + 1
        const v = P * Math.pow(1+r/n, n*y) + (r > 0 ? PMT * (Math.pow(1+r/n, n*y) - 1) / (r/n) * (1+r/n) : PMT * 12 * y)
        return { year: y, value: +v.toFixed(2), invested: +(P + PMT * 12 * y).toFixed(2) }
      })
      setResult({ final_amount: +fin.toFixed(2), total_invested: +invested.toFixed(2), total_interest: +(fin - invested).toFixed(2), yearly_breakdown: yearly })
    }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem' }}>
      <div className="card">
        <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Interés Compuesto</h3>
        {[
          { label: 'Capital Inicial ($)', key: 'principal', type: 'number' },
          { label: 'Tasa Anual (%)', key: 'annual_rate', type: 'number', step: '0.1' },
          { label: 'Años', key: 'years', type: 'number' },
          { label: 'Aporte Mensual ($)', key: 'monthly_contribution', type: 'number' },
        ].map(inp => (
          <div key={inp.key} className="form-group">
            <label className="label">{inp.label}</label>
            <input className="input-field" type={inp.type} step={inp.step} value={f[inp.key]} onChange={e => setF({ ...f, [inp.key]: e.target.value })} />
          </div>
        ))}
        <div className="form-group"><label className="label">Capitalización</label>
          <select className="select-field" value={f.compound_frequency} onChange={e => setF({ ...f, compound_frequency: e.target.value })}>
            <option value="monthly">Mensual</option><option value="quarterly">Trimestral</option><option value="annually">Anual</option>
          </select>
        </div>
        <button className="btn-primary" style={{ width: '100%' }} onClick={calc}>Calcular</button>
        {result && (
          <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {[
              { label: 'Valor Final', value: fmt(result.final_amount), color: '#0e9f6e', big: true },
              { label: 'Total Invertido', value: fmt(result.total_invested), color: '#111827' },
              { label: 'Intereses Ganados', value: fmt(result.total_interest), color: '#059669' },
            ].map((r, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: '#f9fafb', borderRadius: '0.375rem' }}>
                <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>{r.label}</span>
                <span style={{ fontWeight: r.big ? 700 : 600, color: r.color, fontSize: r.big ? '1.125rem' : '0.875rem' }}>{r.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {result && (
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Crecimiento del Capital</h3>
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={result.yearly_breakdown}>
              <defs>
                <linearGradient id="gVal" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#0e9f6e" stopOpacity={0.2} /><stop offset="95%" stopColor="#0e9f6e" stopOpacity={0} /></linearGradient>
                <linearGradient id="gInv" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#1a56db" stopOpacity={0.2} /><stop offset="95%" stopColor="#1a56db" stopOpacity={0} /></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="year" tickFormatter={v => `Año ${v}`} tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={v => `$${(v/1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={v => fmt(v)} />
              <Legend />
              <Area type="monotone" dataKey="value" name="Valor Total" stroke="#0e9f6e" fill="url(#gVal)" strokeWidth={2} />
              <Area type="monotone" dataKey="invested" name="Total Invertido" stroke="#1a56db" fill="url(#gInv)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

function InvestmentProjection() {
  const [f, setF] = useState({ initial_amount: 10000, monthly_contribution: 300, annual_return: 10, years: 15, inflation_rate: 3 })
  const [result, setResult] = useState(null)

  const calc = async () => {
    try {
      const res = await calculatorsAPI.calculateInvestmentProjection(f)
      setResult(res.data)
    } catch {
      const P = +f.initial_amount, pmt = +f.monthly_contribution, r = +f.annual_return / 100 / 12, inf = +f.inflation_rate / 100, n = +f.years * 12
      const proj = P * Math.pow(1+r, n) + (r > 0 ? pmt * (Math.pow(1+r, n) - 1) / r : pmt * n)
      const invested = P + pmt * n
      const yearly = Array.from({ length: +f.years }, (_, i) => {
        const y = i + 1, m = y * 12
        const nom = P * Math.pow(1+r, m) + (r > 0 ? pmt * (Math.pow(1+r, m) - 1) / r : pmt * m)
        return { year: y, nominal: +nom.toFixed(2), real: +(nom / Math.pow(1+inf, y)).toFixed(2), invested: +(P + pmt * m).toFixed(2) }
      })
      setResult({ projected_value: +proj.toFixed(2), real_value: +(proj / Math.pow(1+inf, +f.years)).toFixed(2), total_invested: +invested.toFixed(2), total_return: +(proj - invested).toFixed(2), total_return_pct: +((proj - invested) / invested * 100).toFixed(2), yearly_data: yearly })
    }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem' }}>
      <div className="card">
        <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Proyección de Inversión</h3>
        {[
          { label: 'Inversión Inicial ($)', key: 'initial_amount' },
          { label: 'Aporte Mensual ($)', key: 'monthly_contribution' },
          { label: 'Rendimiento Anual (%)', key: 'annual_return', step: '0.1' },
          { label: 'Años', key: 'years' },
          { label: 'Inflación Anual (%)', key: 'inflation_rate', step: '0.1' },
        ].map(inp => (
          <div key={inp.key} className="form-group">
            <label className="label">{inp.label}</label>
            <input className="input-field" type="number" step={inp.step || '1'} value={f[inp.key]} onChange={e => setF({ ...f, [inp.key]: e.target.value })} />
          </div>
        ))}
        <button className="btn-primary" style={{ width: '100%' }} onClick={calc}>Proyectar</button>
        {result && (
          <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {[
              { label: 'Valor Nominal', value: fmt(result.projected_value), color: '#1a56db', big: true },
              { label: 'Valor Real (ajust. inflación)', value: fmt(result.real_value), color: '#7e3af2' },
              { label: 'Total Invertido', value: fmt(result.total_invested), color: '#111827' },
              { label: 'Retorno Total', value: `${fmtPct(result.total_return_pct)} (${fmt(result.total_return)})`, color: '#059669' },
            ].map((r, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: '#f9fafb', borderRadius: '0.375rem' }}>
                <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>{r.label}</span>
                <span style={{ fontWeight: r.big ? 700 : 600, color: r.color, fontSize: r.big ? '1rem' : '0.8125rem' }}>{r.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {result && (
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Proyección Nominal vs Real</h3>
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={result.yearly_data}>
              <defs>
                <linearGradient id="gNom" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#1a56db" stopOpacity={0.2} /><stop offset="95%" stopColor="#1a56db" stopOpacity={0} /></linearGradient>
                <linearGradient id="gReal" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#7e3af2" stopOpacity={0.2} /><stop offset="95%" stopColor="#7e3af2" stopOpacity={0} /></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="year" tickFormatter={v => `Año ${v}`} tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={v => `$${(v/1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={v => fmt(v)} />
              <Legend />
              <Area type="monotone" dataKey="nominal" name="Valor Nominal" stroke="#1a56db" fill="url(#gNom)" strokeWidth={2} />
              <Area type="monotone" dataKey="real" name="Valor Real" stroke="#7e3af2" fill="url(#gReal)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

function ROICalc() {
  const [f, setF] = useState({ initial_investment: 5000, final_value: 8500, years: 3 })
  const [result, setResult] = useState(null)

  const calc = async () => {
    try {
      const res = await calculatorsAPI.calculateROI(f)
      setResult(res.data)
    } catch {
      const init = +f.initial_investment, fin = +f.final_value, t = +f.years
      const gain = fin - init
      const roi = (gain / init * 100).toFixed(2)
      const cagr = ((Math.pow(fin / init, 1 / t) - 1) * 100).toFixed(2)
      setResult({ total_roi_pct: +roi, annualized_roi_pct: +cagr, total_gain: +gain.toFixed(2), cagr: +cagr })
    }
  }

  return (
    <div style={{ maxWidth: '480px' }}>
      <div className="card">
        <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Calculadora de ROI</h3>
        <div className="form-group"><label className="label">Inversión Inicial ($)</label>
          <input className="input-field" type="number" value={f.initial_investment} onChange={e => setF({ ...f, initial_investment: e.target.value })} />
        </div>
        <div className="form-group"><label className="label">Valor Final ($)</label>
          <input className="input-field" type="number" value={f.final_value} onChange={e => setF({ ...f, final_value: e.target.value })} />
        </div>
        <div className="form-group"><label className="label">Período (años)</label>
          <input className="input-field" type="number" value={f.years} onChange={e => setF({ ...f, years: e.target.value })} />
        </div>
        <button className="btn-primary" style={{ width: '100%' }} onClick={calc}>Calcular ROI</button>
        {result && (
          <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {[
              { label: 'ROI Total', value: fmtPct(result.total_roi_pct), color: result.total_roi_pct >= 0 ? '#059669' : '#dc2626', big: true },
              { label: 'ROI Anualizado (CAGR)', value: fmtPct(result.cagr), color: result.cagr >= 0 ? '#059669' : '#dc2626' },
              { label: 'Ganancia Total', value: fmt(result.total_gain), color: result.total_gain >= 0 ? '#059669' : '#dc2626' },
            ].map((r, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.875rem', background: '#f9fafb', borderRadius: '0.5rem', border: '1px solid #e5e7eb' }}>
                <span style={{ fontWeight: 500 }}>{r.label}</span>
                <span style={{ fontWeight: r.big ? 700 : 600, color: r.color, fontSize: r.big ? '1.25rem' : '1rem' }}>{r.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function SavingsGoalCalc() {
  const [f, setF] = useState({ target_amount: 20000, current_savings: 2000, monthly_contribution: 500, annual_rate: 5 })
  const [result, setResult] = useState(null)

  const calc = async () => {
    try {
      const res = await calculatorsAPI.calculateSavingsGoal(f)
      setResult(res.data)
    } catch {
      const target = +f.target_amount, cur = +f.current_savings, pmt = +f.monthly_contribution, r = +f.annual_rate / 100 / 12
      let months = 0, bal = cur
      while (bal < target && months < 1200) { bal = bal * (1 + r) + pmt; months++ }
      const ed = new Date(); ed.setMonth(ed.getMonth() + months)
      setResult({ months_to_reach: months, estimated_date: ed.toISOString().split('T')[0], monthly_needed: pmt, total_contributions: +(pmt * months).toFixed(2), interest_earned: +(bal - cur - pmt * months).toFixed(2) })
    }
  }

  const pct = f.target_amount > 0 ? Math.min(100, (f.current_savings / f.target_amount * 100)).toFixed(1) : 0

  return (
    <div style={{ maxWidth: '520px' }}>
      <div className="card">
        <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Calculadora de Meta de Ahorro</h3>
        {[
          { label: 'Meta ($)', key: 'target_amount' },
          { label: 'Ahorro Actual ($)', key: 'current_savings' },
          { label: 'Aporte Mensual ($)', key: 'monthly_contribution' },
          { label: 'Tasa Anual (%)', key: 'annual_rate', step: '0.1' },
        ].map(inp => (
          <div key={inp.key} className="form-group">
            <label className="label">{inp.label}</label>
            <input className="input-field" type="number" step={inp.step || '1'} value={f[inp.key]} onChange={e => setF({ ...f, [inp.key]: e.target.value })} />
          </div>
        ))}
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '0.375rem' }}>
            <span>Progreso actual</span><span>{pct}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${pct}%`, background: '#0e9f6e' }} />
          </div>
        </div>
        <button className="btn-primary" style={{ width: '100%' }} onClick={calc}>Calcular</button>
        {result && (
          <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {[
              { label: 'Meses para alcanzar meta', value: `${result.months_to_reach} meses`, big: true, color: '#1a56db' },
              { label: 'Fecha estimada', value: result.estimated_date, color: '#111827' },
              { label: 'Total aportes', value: fmt(result.total_contributions), color: '#374151' },
              { label: 'Intereses ganados', value: fmt(result.interest_earned), color: '#059669' },
            ].map((r, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: '#f9fafb', borderRadius: '0.375rem' }}>
                <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>{r.label}</span>
                <span style={{ fontWeight: r.big ? 700 : 600, color: r.color, fontSize: r.big ? '1rem' : '0.875rem' }}>{r.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

const TABS = [
  { id: 'loan', label: '📋 Préstamo', component: LoanCalc },
  { id: 'compound', label: '📈 Interés Compuesto', component: CompoundCalc },
  { id: 'investment', label: '💹 Inversión', component: InvestmentProjection },
  { id: 'roi', label: '🎯 ROI', component: ROICalc },
  { id: 'savings', label: '🐷 Meta de Ahorro', component: SavingsGoalCalc },
]

export default function Calculators() {
  const [activeTab, setActiveTab] = useState('loan')
  const ActiveComp = TABS.find(t => t.id === activeTab)?.component || LoanCalc

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Calculadoras Financieras</h1><p className="page-subtitle">Herramientas para planificar tus finanzas</p></div>
      </div>
      <div className="tabs">
        {TABS.map(t => (
          <button key={t.id} className={`tab ${activeTab === t.id ? 'active' : ''}`} onClick={() => setActiveTab(t.id)}>{t.label}</button>
        ))}
      </div>
      <ActiveComp />
    </div>
  )
}
