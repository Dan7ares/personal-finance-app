import { useState, useEffect } from 'react'
import { budgetAPI } from '../services/api'
import Modal from '../components/Modal'
import toast from 'react-hot-toast'

const fmt = (n) => new Intl.NumberFormat('es-US', { style: 'currency', currency: 'USD' }).format(n || 0)
const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
const EMPTY = { name: '', type: 'expense', monthly_limit: '', color: '#1a56db', icon: '📦' }

export default function Budget() {
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const [comparison, setComparison] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)

  const load = async () => {
    setLoading(true)
    try {
      const res = await budgetAPI.getComparison({ month, year })
      setComparison(res.data)
    } catch { toast.error('Error cargando presupuesto') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [month, year])

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const data = { ...form, month, year }
      if (editing) { await budgetAPI.update(editing.id, data); toast.success('Actualizado') }
      else { await budgetAPI.create(data); toast.success('Categoría creada') }
      setModal(false); load()
    } catch (err) { toast.error(err.message) }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar esta categoría?')) return
    try { await budgetAPI.delete(id); toast.success('Eliminada'); load() }
    catch (err) { toast.error(err.message) }
  }

  const totalBudget = comparison.reduce((s, c) => s + parseFloat(c.monthly_limit || 0), 0)
  const totalSpent = comparison.reduce((s, c) => s + parseFloat(c.actual_spent || 0), 0)
  const totalRemaining = totalBudget - totalSpent
  const totalPct = totalBudget > 0 ? (totalSpent / totalBudget * 100).toFixed(1) : 0

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Presupuesto</h1><p className="page-subtitle">Control de gastos por categorías</p></div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <select className="select-field" style={{ width: 'auto' }} value={month} onChange={e => setMonth(+e.target.value)}>
            {MONTHS.map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
          </select>
          <input className="input-field" type="number" style={{ width: '90px' }} value={year} onChange={e => setYear(+e.target.value)} />
          <button className="btn-primary" onClick={() => { setEditing(null); setForm(EMPTY); setModal(true) }}>+ Categoría</button>
        </div>
      </div>

      {/* Resumen */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          { label: 'Presupuestado', value: fmt(totalBudget), color: '#1a56db' },
          { label: 'Gastado', value: fmt(totalSpent), color: '#dc2626' },
          { label: 'Disponible', value: fmt(totalRemaining), color: totalRemaining >= 0 ? '#059669' : '#dc2626' },
          { label: '% Utilizado', value: `${totalPct}%`, color: +totalPct >= 100 ? '#dc2626' : +totalPct >= 80 ? '#ff5a1f' : '#059669' },
        ].map((s, i) => (
          <div key={i} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginBottom: '0.25rem' }}>{s.label}</div>
            <div style={{ fontSize: '1.375rem', fontWeight: 700, color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Categorías */}
      {loading ? (
        <div className="empty-state"><div className="loading-spinner" /></div>
      ) : comparison.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon">📊</span>
          <p className="empty-state-text">Sin categorías para este período</p>
          <button className="btn-primary" style={{ marginTop: '1rem' }} onClick={() => { setEditing(null); setForm(EMPTY); setModal(true) }}>Crear categoría</button>
        </div>
      ) : (
        <div className="card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {comparison.map(cat => {
              const pct = +cat.utilization_pct
              const barColor = pct >= 100 ? '#f05252' : pct >= 80 ? '#ff5a1f' : '#0e9f6e'
              return (
                <div key={cat.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span>{cat.icon || '📦'}</span>
                      <span style={{ fontWeight: 500 }}>{cat.name}</span>
                      <span className={`badge ${pct >= 100 ? 'badge-danger' : pct >= 80 ? 'badge-warning' : 'badge-success'}`}>{pct}%</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.875rem' }}>
                      <span>{fmt(cat.actual_spent)} / {fmt(cat.monthly_limit)}</span>
                      <button className="btn-ghost btn-sm" onClick={() => { setEditing(cat); setForm({ name: cat.name, type: cat.type, monthly_limit: cat.monthly_limit, color: cat.color, icon: cat.icon }); setModal(true) }}>✏️</button>
                      <button className="btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => handleDelete(cat.id)}>🗑️</button>
                    </div>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${Math.min(pct, 100)}%`, background: barColor }} />
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.25rem', textAlign: 'right' }}>
                    Disponible: {fmt(cat.remaining)}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <Modal isOpen={modal} onClose={() => setModal(false)} title={editing ? 'Editar Categoría' : 'Nueva Categoría'}>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group"><label className="label">Nombre *</label>
              <input className="input-field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group"><label className="label">Ícono</label>
              <input className="input-field" value={form.icon || ''} onChange={e => setForm({ ...form, icon: e.target.value })} placeholder="Ej: 🍔" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="label">Tipo</label>
              <select className="select-field" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                <option value="expense">Gasto</option><option value="income">Ingreso</option>
              </select>
            </div>
            <div className="form-group"><label className="label">Límite Mensual ($) *</label>
              <input className="input-field" type="number" step="0.01" value={form.monthly_limit} onChange={e => setForm({ ...form, monthly_limit: e.target.value })} required />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
            <button type="submit" className="btn-primary">Guardar</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
