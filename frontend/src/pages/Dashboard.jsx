import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, Legend, ResponsiveContainer } from 'recharts'
import { reportsAPI, transactionsAPI, savingsAPI } from '../services/api'
import StatCard from '../components/StatCard'
import toast from 'react-hot-toast'

const fmt = (n) => new Intl.NumberFormat('es-US', { style: 'currency', currency: 'USD' }).format(n || 0)
const PIE_COLORS = ['#1a56db','#0e9f6e','#7e3af2','#ff5a1f','#f05252','#fbbf24','#06b6d4','#84cc16']

export default function Dashboard() {
  const [summary, setSummary] = useState(null)
  const [monthly, setMonthly] = useState([])
  const [categories, setCategories] = useState([])
  const [recentTx, setRecentTx] = useState([])
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [s, m, c, tx, g] = await Promise.all([
          reportsAPI.getSummary(),
          reportsAPI.getMonthly({ months: 6 }),
          reportsAPI.getCategories(),
          transactionsAPI.getAll({ limit: 5 }),
          savingsAPI.getAll(),
        ])
        setSummary(s.data)
        setMonthly(m.data)
        setCategories(c.data)
        setRecentTx(tx.data)
        setGoals(g.data.slice(0, 3))
      } catch (e) {
        toast.error('Error cargando datos del dashboard')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) return (
    <div className="empty-state"><div className="loading-spinner" /><p style={{ marginTop: '1rem' }}>Cargando dashboard...</p></div>
  )

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Resumen de tus finanzas personales</p>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <StatCard title="Patrimonio Neto" value={fmt(summary?.net_worth)} icon="💎" color="primary" subtitle="Activos - Pasivos" />
        <StatCard title="Ingresos del Mes" value={fmt(summary?.monthly_income)} icon="💵" color="success" />
        <StatCard title="Gastos del Mes" value={fmt(summary?.monthly_expenses)} icon="💸" color="danger" />
        <StatCard title="Balance del Mes" value={fmt(summary?.monthly_balance)} icon="⚖️"
          color={summary?.monthly_balance >= 0 ? 'success' : 'danger'} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        {/* Ingresos vs Gastos */}
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Ingresos vs Gastos (6 meses)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={monthly}>
              <XAxis dataKey="month_name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={(v) => fmt(v)} />
              <Legend />
              <Bar dataKey="income" name="Ingresos" fill="#0e9f6e" radius={[4,4,0,0]} />
              <Bar dataKey="expenses" name="Gastos" fill="#f05252" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Gastos por Categoría */}
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Gastos por Categoría</h3>
          {categories.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={categories} dataKey="total" nameKey="category" cx="50%" cy="50%" outerRadius={80} label={({ category, percentage }) => `${category} ${percentage}%`}>
                  {categories.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => fmt(v)} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state"><span className="empty-state-icon">📊</span><p>Sin datos de categorías</p></div>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* Últimas Transacciones */}
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Últimas Transacciones</h3>
          {recentTx.length > 0 ? (
            <table className="table">
              <thead><tr><th>Fecha</th><th>Descripción</th><th>Monto</th></tr></thead>
              <tbody>
                {recentTx.map(tx => (
                  <tr key={tx.id}>
                    <td style={{ fontSize: '0.8125rem', color: '#6b7280' }}>{tx.date}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{tx.description || '—'}</div>
                      <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{tx.category}</div>
                    </td>
                    <td className={tx.type === 'income' ? 'amount-positive' : 'amount-negative'}>
                      {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state"><span className="empty-state-icon">💳</span><p>Sin transacciones recientes</p></div>
          )}
        </div>

        {/* Metas de Ahorro */}
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Metas de Ahorro</h3>
          {goals.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {goals.map(g => (
                <div key={g.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.375rem' }}>
                    <span style={{ fontWeight: 500 }}>{g.icon} {g.name}</span>
                    <span style={{ fontSize: '0.8125rem', color: '#6b7280' }}>{g.progress_pct}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${Math.min(g.progress_pct, 100)}%`, background: g.color }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.25rem', fontSize: '0.75rem', color: '#9ca3af' }}>
                    <span>{fmt(g.current_amount)}</span>
                    <span>{fmt(g.target_amount)}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state"><span className="empty-state-icon">🐷</span><p>Sin metas de ahorro</p></div>
          )}
        </div>
      </div>
    </div>
  )
}
