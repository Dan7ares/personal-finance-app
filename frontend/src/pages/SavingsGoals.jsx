import { useState, useEffect } from 'react'
import { savingsAPI } from '../services/api'
import Modal from '../components/Modal'
import StatCard from '../components/StatCard'
import toast from 'react-hot-toast'

const fmt = (n) => new Intl.NumberFormat('es-US', { style: 'currency', currency: 'USD' }).format(n || 0)
const PRIO = { high: { label: 'Alta', cls: 'badge-danger' }, medium: { label: 'Media', cls: 'badge-warning' }, low: { label: 'Baja', cls: 'badge-gray' } }
const EMPTY = { name: '', description: '', target_amount: '', current_amount: '0', deadline: '', priority: 'medium', color: '#0e9f6e', icon: '🎯' }
const EMPTY_CONTRIB = { amount: '', date: new Date().toISOString().split('T')[0], notes: '' }

export default function SavingsGoals() {
  const [goals, setGoals] = useState([])
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [contribModal, setContribModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [selected, setSelected] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [contrib, setContrib] = useState(EMPTY_CONTRIB)

  const load = async () => {
    try {
      const [g, s] = await Promise.all([savingsAPI.getAll(), savingsAPI.getStats()])
      setGoals(g.data); setStats(s.data)
    } catch { toast.error('Error cargando metas') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editing) { await savingsAPI.update(editing.id, form); toast.success('Meta actualizada') }
      else { await savingsAPI.create(form); toast.success('Meta creada') }
      setModal(false); load()
    } catch (err) { toast.error(err.message) }
  }

  const handleContrib = async (e) => {
    e.preventDefault()
    try {
      await savingsAPI.addContribution(selected.id, contrib)
      toast.success('Aporte registrado'); setContribModal(false); load()
    } catch (err) { toast.error(err.message) }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar esta meta?')) return
    try { await savingsAPI.delete(id); toast.success('Eliminada'); load() }
    catch (err) { toast.error(err.message) }
  }

  if (loading) return <div className="empty-state"><div className="loading-spinner" /></div>

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Metas de Ahorro</h1><p className="page-subtitle">Rastrea tus objetivos financieros</p></div>
        <button className="btn-primary" onClick={() => { setEditing(null); setForm(EMPTY); setModal(true) }}>+ Nueva Meta</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <StatCard title="Metas Activas" value={stats?.goals_count || 0} icon="🎯" color="primary" />
        <StatCard title="Total Ahorrado" value={fmt(stats?.total_saved)} icon="💰" color="success" />
        <StatCard title="Total Objetivo" value={fmt(stats?.total_target)} icon="🏆" color="purple" />
        <StatCard title="Progreso General" value={`${stats?.overall_progress_pct || 0}%`} icon="📈" color="warning" />
      </div>

      {goals.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon">🐷</span>
          <p className="empty-state-text">Sin metas de ahorro. ¡Crea la primera!</p>
          <button className="btn-primary" style={{ marginTop: '1rem' }} onClick={() => { setEditing(null); setForm(EMPTY); setModal(true) }}>Crear meta</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: '1rem' }}>
          {goals.map(goal => (
            <div key={goal.id} className="card" style={{ borderTop: `4px solid ${goal.color}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <div>
                  <div style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>{goal.icon}</div>
                  <div style={{ fontWeight: 600 }}>{goal.name}</div>
                  {goal.description && <div style={{ fontSize: '0.8125rem', color: '#6b7280' }}>{goal.description}</div>}
                </div>
                <span className={`badge ${PRIO[goal.priority]?.cls || 'badge-gray'}`}>{PRIO[goal.priority]?.label}</span>
              </div>

              <div style={{ marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.375rem' }}>
                  <span style={{ fontWeight: 600, color: goal.color }}>{fmt(goal.current_amount)}</span>
                  <span style={{ color: '#6b7280' }}>de {fmt(goal.target_amount)}</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${Math.min(goal.progress_pct, 100)}%`, background: goal.color }} />
                </div>
                <div style={{ textAlign: 'right', fontSize: '0.8125rem', color: '#6b7280', marginTop: '0.25rem' }}>{goal.progress_pct}% completado</div>
              </div>

              {goal.deadline && (
                <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginBottom: '0.5rem' }}>
                  📅 Fecha límite: {goal.deadline} {goal.days_remaining != null && `(${goal.days_remaining} días)`}
                </div>
              )}
              {goal.monthly_required && (
                <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginBottom: '0.75rem' }}>
                  💡 Aporte mensual sugerido: <strong>{fmt(goal.monthly_required)}</strong>
                </div>
              )}

              {goal.is_completed && (
                <div style={{ background: '#d1fae5', color: '#065f46', padding: '0.5rem', borderRadius: '0.375rem', fontSize: '0.875rem', textAlign: 'center', marginBottom: '0.75rem' }}>
                  ✅ ¡Meta alcanzada!
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn-success btn-sm" onClick={() => { setSelected(goal); setContrib(EMPTY_CONTRIB); setContribModal(true) }}>💵 Aportar</button>
                <button className="btn-secondary btn-sm" onClick={() => { setEditing(goal); setForm({ name: goal.name, description: goal.description, target_amount: goal.target_amount, current_amount: goal.current_amount, deadline: goal.deadline || '', priority: goal.priority, color: goal.color, icon: goal.icon }); setModal(true) }}>✏️</button>
                <button className="btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => handleDelete(goal.id)}>🗑️</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Crear/Editar */}
      <Modal isOpen={modal} onClose={() => setModal(false)} title={editing ? 'Editar Meta' : 'Nueva Meta de Ahorro'}>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group"><label className="label">Nombre *</label>
              <input className="input-field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group"><label className="label">Ícono</label>
              <input className="input-field" value={form.icon} onChange={e => setForm({ ...form, icon: e.target.value })} />
            </div>
          </div>
          <div className="form-group"><label className="label">Descripción</label>
            <textarea className="input-field" rows={2} value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group"><label className="label">Objetivo ($) *</label>
              <input className="input-field" type="number" step="0.01" value={form.target_amount} onChange={e => setForm({ ...form, target_amount: e.target.value })} required />
            </div>
            <div className="form-group"><label className="label">Ahorro Actual ($)</label>
              <input className="input-field" type="number" step="0.01" value={form.current_amount} onChange={e => setForm({ ...form, current_amount: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="label">Fecha Límite</label>
              <input className="input-field" type="date" value={form.deadline || ''} onChange={e => setForm({ ...form, deadline: e.target.value })} />
            </div>
            <div className="form-group"><label className="label">Prioridad</label>
              <select className="select-field" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
                <option value="high">Alta</option><option value="medium">Media</option><option value="low">Baja</option>
              </select>
            </div>
          </div>
          <div className="form-group"><label className="label">Color</label>
            <input className="input-field" type="color" value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} style={{ height: '2.5rem', padding: '0.25rem' }} />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
            <button type="submit" className="btn-primary">Guardar</button>
          </div>
        </form>
      </Modal>

      {/* Modal Aporte */}
      <Modal isOpen={contribModal} onClose={() => setContribModal(false)} title={`Aporte a: ${selected?.name || ''}`}>
        <form onSubmit={handleContrib}>
          <div className="form-group"><label className="label">Monto ($) *</label>
            <input className="input-field" type="number" step="0.01" value={contrib.amount} onChange={e => setContrib({ ...contrib, amount: e.target.value })} required />
          </div>
          <div className="form-group"><label className="label">Fecha *</label>
            <input className="input-field" type="date" value={contrib.date} onChange={e => setContrib({ ...contrib, date: e.target.value })} required />
          </div>
          <div className="form-group"><label className="label">Notas</label>
            <input className="input-field" value={contrib.notes} onChange={e => setContrib({ ...contrib, notes: e.target.value })} />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={() => setContribModal(false)}>Cancelar</button>
            <button type="submit" className="btn-success">Registrar Aporte</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
