import { useState, useEffect } from 'react'
import { accountsAPI } from '../services/api'
import StatCard from '../components/StatCard'
import Modal from '../components/Modal'
import toast from 'react-hot-toast'

const fmt = (n) => new Intl.NumberFormat('es-US', { style: 'currency', currency: 'USD' }).format(n || 0)
const TYPE_LABELS = { checking: 'Corriente', savings: 'Ahorros', credit: 'Crédito', cash: 'Efectivo', investment: 'Inversión' }
const TYPE_COLORS = { checking: 'primary', savings: 'success', credit: 'danger', cash: 'warning', investment: 'purple' }
const EMPTY_FORM = { name: '', type: 'checking', balance: '', currency: 'USD', institution: '', color: '#1a56db' }

export default function Accounts() {
  const [accounts, setAccounts] = useState([])
  const [summary, setSummary] = useState({})
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)

  const load = async () => {
    try {
      const res = await accountsAPI.getAll()
      setAccounts(res.data)
      setSummary(res.summary)
    } catch { toast.error('Error cargando cuentas') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setModal(true) }
  const openEdit = (acc) => { setEditing(acc); setForm({ ...acc }); setModal(true) }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editing) { await accountsAPI.update(editing.id, form); toast.success('Cuenta actualizada') }
      else { await accountsAPI.create(form); toast.success('Cuenta creada') }
      setModal(false); load()
    } catch (err) { toast.error(err.message) }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar esta cuenta?')) return
    try { await accountsAPI.delete(id); toast.success('Cuenta eliminada'); load() }
    catch (err) { toast.error(err.message) }
  }

  if (loading) return <div className="empty-state"><div className="loading-spinner" /></div>

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Cuentas Bancarias</h1>
          <p className="page-subtitle">Gestiona tus cuentas y balances</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ Nueva Cuenta</button>
      </div>

      {/* Stats */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: '1.5rem' }}>
        <StatCard title="Total Activos" value={fmt(summary?.total_assets)} icon="📈" color="success" />
        <StatCard title="Total Pasivos" value={fmt(summary?.total_liabilities)} icon="📉" color="danger" />
        <StatCard title="Patrimonio Neto" value={fmt(summary?.net_worth)} icon="💎" color="primary" />
      </div>

      {/* Lista de cuentas */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: '1rem' }}>
        {accounts.map(acc => (
          <div key={acc.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '1rem' }}>{acc.name}</div>
                {acc.institution && <div style={{ fontSize: '0.8125rem', color: '#6b7280' }}>{acc.institution}</div>}
              </div>
              <span className={`badge badge-${TYPE_COLORS[acc.type] || 'gray'}`}>
                {TYPE_LABELS[acc.type] || acc.type}
              </span>
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: acc.balance >= 0 ? '#059669' : '#dc2626', marginBottom: '1rem' }}>
              {fmt(acc.balance)}
            </div>
            <div style={{ fontSize: '0.8125rem', color: '#9ca3af', marginBottom: '0.75rem' }}>{acc.currency}</div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn-secondary btn-sm" onClick={() => openEdit(acc)}>✏️ Editar</button>
              <button className="btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => handleDelete(acc.id)}>🗑️ Eliminar</button>
            </div>
          </div>
        ))}
        {accounts.length === 0 && (
          <div className="empty-state" style={{ gridColumn: '1/-1' }}>
            <span className="empty-state-icon">🏦</span>
            <p className="empty-state-text">No tienes cuentas registradas</p>
            <button className="btn-primary" style={{ marginTop: '1rem' }} onClick={openCreate}>Crear primera cuenta</button>
          </div>
        )}
      </div>

      {/* Modal */}
      <Modal isOpen={modal} onClose={() => setModal(false)} title={editing ? 'Editar Cuenta' : 'Nueva Cuenta'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="label">Nombre *</label>
            <input className="input-field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="label">Tipo</label>
              <select className="select-field" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                {Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="label">Moneda</label>
              <select className="select-field" value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })}>
                <option value="USD">USD</option><option value="EUR">EUR</option><option value="COP">COP</option><option value="MXN">MXN</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="label">Balance Inicial ($)</label>
              <input className="input-field" type="number" step="0.01" value={form.balance} onChange={e => setForm({ ...form, balance: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="label">Color</label>
              <input className="input-field" type="color" value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} style={{ height: '2.5rem', padding: '0.25rem' }} />
            </div>
          </div>
          <div className="form-group">
            <label className="label">Institución bancaria</label>
            <input className="input-field" value={form.institution || ''} onChange={e => setForm({ ...form, institution: e.target.value })} placeholder="Ej: Banco Nacional" />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
            <button type="button" className="btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
            <button type="submit" className="btn-primary">{editing ? 'Guardar Cambios' : 'Crear Cuenta'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
