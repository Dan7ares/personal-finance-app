import { useState, useEffect } from 'react'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend, AreaChart, Area, ResponsiveContainer } from 'recharts'
import { reportsAPI } from '../services/api'
import toast from 'react-hot-toast'

const fmt = (n) => new Intl.NumberFormat('es-US', { style: 'currency', currency: 'USD' }).format(n || 0)
const PIE_COLORS = ['#1a56db','#0e9f6e','#7e3af2','#ff5a1f','#f05252','#fbbf24','#06b6d4','#84cc16','#ec4899']
const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']

export default function Reports() {
  const [monthly, setMonthly] = useState([])
  const [categories, setCategories] = useState([])
  const [netWorth, setNetWorth] = useState([])
  const [summary, setSummary] = useState({})
  const [loading, setLoading] = useState(true)
  const now = new Date()
  const [selMonth, setSelMonth] = useState(now.getMonth() + 1)
  const [selYear, setSelYear] = useState(now.getFullYear())

  useEffect(() => {
    const load = async () => {
      try {
        const [m, c, nw, s] = await Promise.all([
          reportsAPI.getMonthly({ months: 12 }),
          reportsAPI.getCategories({ month: selMonth, year: selYear }),
          reportsAPI.getNetWorthHistory(),
          reportsAPI.getSummary(),
        ])
        setMonthly(m.data); setCategories(c.data); setNetWorth(nw.data); setSummary(s.data)
      } catch { toast.error('Error cargando reportes') }
      finally { setLoading(false) }
    }
    load()
  }, [selMonth, selYear])

  const savingsRate = summary.monthly_income > 0
    ? ((summary.monthly_balance / summary.monthly_income) * 100).toFixed(1) : 0

  if (loading) return <div className="empty-state"><div className="loading-spinner" /></div>

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Reportes</h1><p className="page-subtitle">Analytics y visualizaciones financieras</p></div>
      </div>

      {/* Resumen del mes seleccionado */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontWeight: 600 }}>Resumen del Período</h3>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <select className="select-field" style={{ width: 'auto' }} value={selMonth} onChange={e => setSelMonth(+e.target.value)}>
              {MONTHS.map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
            </select>
            <input className="input-field" type="number" style={{ width: '90px' }} value={selYear} onChange={e => setSelYear(+e.target.value)} />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '1rem' }}>
          {[
            { label: 'Ingresos', value: fmt(summary.monthly_income), color: '#059669' },
            { label: 'Gastos', value: fmt(summary.monthly_expenses), color: '#dc2626' },
            { label: 'Ahorro', value: fmt(summary.monthly_balance), color: summary.monthly_balance >= 0 ? '#059669' : '#dc2626' },
            { label: 'Tasa de Ahorro', value: `${savingsRate}%`, color: +savingsRate >= 20 ? '#059669' : +savingsRate >= 10 ? '#ff5a1f' : '#dc2626' },
          ].map((s, i) => (
            <div key={i} style={{ textAlign: 'center', padding: '1rem', background: '#f9fafb', borderRadius: '0.5rem' }}>
              <div style={{ fontSize: '0.8125rem', color: '#6b7280' }}>{s.label}</div>
              <div style={{ fontSize: '1.375rem', fontWeight: 700, color: s.color, marginTop: '0.25rem' }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Patrimonio Neto */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Patrimonio Neto (12 meses)</h3>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={netWorth}>
            <defs>
              <linearGradient id="colorNW" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#1a56db" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#1a56db" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="month_name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
            <Tooltip formatter={v => fmt(v)} />
            <Area type="monotone" dataKey="net_worth" name="Patrimonio" stroke="#1a56db" fill="url(#colorNW)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Ingresos vs Gastos */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Ingresos vs Gastos (12 meses)</h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={monthly}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="month_name" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
            <Tooltip formatter={v => fmt(v)} />
            <Legend />
            <Bar dataKey="income" name="Ingresos" fill="#0e9f6e" radius={[3,3,0,0]} />
            <Bar dataKey="expenses" name="Gastos" fill="#f05252" radius={[3,3,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Gastos por categoría */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Gastos por Categoría</h3>
          {categories.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={categories} dataKey="total" nameKey="category" cx="50%" cy="50%" outerRadius={90} label={({ percentage }) => `${percentage}%`}>
                  {categories.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={v => fmt(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : <div className="empty-state"><span>📊</span><p>Sin datos de categorías</p></div>}
        </div>
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Detalle por Categoría</h3>
          {categories.length > 0 ? (
            <table className="table">
              <thead><tr><th>Categoría</th><th>Total</th><th>%</th></tr></thead>
              <tbody>
                {categories.map((c, i) => (
                  <tr key={i}>
                    <td style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ width: 10, height: 10, borderRadius: '50%', background: PIE_COLORS[i % PIE_COLORS.length], flexShrink: 0 }} />
                      {c.category}
                    </td>
                    <td className="amount-negative">{fmt(c.total)}</td>
                    <td><span className="badge badge-gray">{c.percentage}%</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <div className="empty-state"><p>Sin datos</p></div>}
        </div>
      </div>
    </div>
  )
}
