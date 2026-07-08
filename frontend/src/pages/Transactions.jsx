import { useState, useEffect } from 'react'
import { transactionsAPI, accountsAPI } from '../services/api'
import Modal from '../components/Modal'
import toast from 'react-hot-toast'

const fmt = (n) => new Intl.NumberFormat('es-US', { style: 'currency', currency: 'USD' }).format(n || 0)
const EXPENSE_CATS = ['Vivienda','Alimentación','Transporte','Salud','Educación','Entretenimiento','Ropa','Servicios','Deudas','Otros']
const INCOME_CATS = ['Salario','Freelance','Inversiones','Intereses','Alquiler','Otros']
const EMPTY_FORM = { account_id: '', type: 'expense', amount: '', category: '', subcategory: '', description: '', notes: '', date: new Date().toISOString().split('T')[0] }

export default function Transactions() {
  const [transactions, setTransactions] = useState([])
  const [accounts, setAccounts] = useState([])
  const [summary, setSummary] = useState({})
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [filters, setFilters] = useState({ type: '', category: '', account_id: '', date_from: '', date_to: '', search: '' })

  const load = async (f = filters) => {
    setLoading(true)
    try {
      const params = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''))
      const res = await transactionsAPI.getAll({ ...params, limit: 50 })
      setTransactions(res.data)
      setSummary(res.summary)
    } catch { toast.error('Error cargando transacciones') }
    finally { setLoading(false) }
  }

  useEffect(() => {
    accountsAPI.getAll().then(r => setAccounts(r.data)).catch(() => {})
    load()
  }, [])

  const handleFilter = (k, v) => {
    const f = { ...filters, [k]: v }
    setFilters(f); load(f)
  }
  const clearFilters = () => { const f = { type: '', category: '', account_id: '', date_from: '', date_to: '', search: '' }; setFilters(f); load(f) }

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setModal(true) }
  const openEdit = (tx) => { setEditing(tx); setForm({ ...tx, date: tx.date }); setModal(true) }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editing) { await transactionsAPI.update(editing.id, form); toast.success('Transacción actualizada') }
      else { await transactionsAPI.create(form); toast.success('Transacción registrada') }
      setModal(false); load()
    } catch (err) { toast.error(err.message) }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar esta transacción?')) return
    try { await transactionsAPI.delete(id); toast.success('Eliminada'); load() }
    catch (err) { toast.error(err.message) }
  }

  const cats = form.type === 'income' ? INCOME_CATS : EXPENSE_CATS

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Transacciones</h1>
          <p className="page-subtitle">Historial de ingresos y gastos</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ Nueva Transacción</button>
      </div>

      {/* Resumen */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '0.8rem', color: '#6b7280', marginBottom: '0.25rem' }}>Total Ingresos</div>
          <div style={{ fontSize: '1.375rem', fontWeight: 700, color: '#059669' }}>{fmt(summary?.total_income)}</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '0.8rem', color: '#6b7280', marginBottom: '0.25rem' }}>Total Gastos</div>
          <div style={{ fontSize: '1.375rem', fontWeight: 700, color: '#dc2626' }}>{fmt(summary?.total_expenses)}</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '0.8rem', color: '#6b7280', marginBottom: '0.25rem' }}>Balance</div>
          <div style={{ fontSize: '1.375rem', fontWeight: 700, color: (summary?.total_income - summary?.total_expenses) >= 0 ? '#059669' : '#dc2626' }}>
            {fmt((summary?.total_income || 0) - (summary?.total_expenses || 0))}
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="card" style={{ marginBottom: '1rem', padding: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <select className="select-field" style={{ width: 'auto' }} value={filters.type} onChange={e => handleFilter('type', e.target.value)}>
            <option value="">Todos los tipos</option>
            <option value="income">Ingresos</option>
            <option value="expense">Gastos</option>
          </select>
          <select className="select-field" style={{ width: 'auto' }} value={filters.account_id} onChange={e => handleFilter('account_id', e.target.value)}>
            <option value="">Todas las cuentas</option>
            {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <input className="input-field" style={{ width: '140px' }} type="date" value={filters.date_from} onChange={e => handleFilter('date_from', e.target.value)} />
          <input className="input-field" style={{ width: '140px' }} type="date" value={filters.date_to} onChange={e => handleFilter('date_to', e.target.value)} />
          <input className="input-field" style={{ width: '180px' }} placeholder="Buscar..." value={filters.search} onChange={e => handleFilter('search', e.target.value)} />
          <button className="btn-ghost btn-sm" onClick={clearFilters}>Limpiar</button>
        </div>
      </div>

      {/* Tabla */}
      <div className="table-container">
        {loading ? (
          <div className="empty-state"><div className="loading-spinner" /></div>
        ) : transactions.length === 0 ? (
          <div className="empty-state"><span className="empty-state-icon">💳</span><p className="empty-state-text">Sin transacciones</p></div>
        ) : (
          <table className="table">
            <thead><tr><th>Fecha</th><th>Cuenta</th><th>Descripción</th><th>Categoría</th><th>Tipo</th><th>Monto</th><th></th></tr></thead>
            <tbody>
              {transactions.map(tx => (
                <tr key={tx.id}>
                  <td style={{ color: '#6b7280', fontSize: '0.8125rem' }}>{tx.date}</td>
                  <td style={{ fontSize: '0.8125rem' }}>{tx.account_name || '—'}</td>
                  <td style={{ fontWeight: 500 }}>{tx.description || '—'}</td>
                  <td><span className="badge badge-gray">{tx.category || '—'}</span></td>
                  <td><span className={`badge ${tx.type === 'income' ? 'badge-success' : 'badge-danger'}`}>{tx.type === 'income' ? 'Ingreso' : 'Gasto'}</span></td>
                  <td className={tx.type === 'income' ? 'amount-positive' : 'amount-negative'}>
                    {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)}
                  </td>
                  <td>
                    <button className="btn-ghost btn-sm" onClick={() => openEdit(tx)}>✏️</button>
                    <button className="btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => handleDelete(tx.id)}>🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal */}
      <Modal isOpen={modal} onClose={() => setModal(false)} title={editing ? 'Editar Transacción' : 'Nueva Transacción'}>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="label">Tipo *</label>
              <select className="select-field" value={form.type} onChange={e => setForm({ ...form, type: e.target.value, category: '' })} required>
                <option value="expense">Gasto</option>
                <option value="income">Ingreso</option>
              </select>
            </div>
            <div className="form-group">
              <label className="label">Monto *</label>
              <input className="input-field" type="number" step="0.01" min="0" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="label">Cuenta</label>
              <select className="select-field" value={form.account_id} onChange={e => setForm({ ...form, account_id: e.target.value })}>
                <option value="">Sin cuenta</option>
                {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="label">Categoría</label>
              <select className="select-field" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                <option value="">Seleccionar...</option>
                {cats.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="label">Descripción</label>
              <input className="input-field" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="label">Fecha *</label>
              <input className="input-field" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required />
            </div>
          </div>
          <div className="form-group">
            <label className="label">Notas</label>
            <textarea className="input-field" rows={2} value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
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
