import { useState, useEffect } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { investmentsAPI } from '../services/api'
import Modal from '../components/Modal'
import StatCard from '../components/StatCard'
import toast from 'react-hot-toast'

const fmt = (n) => new Intl.NumberFormat('es-US', { style: 'currency', currency: 'USD' }).format(n || 0)
const fmtPct = (n) => `${(+n || 0).toFixed(2)}%`
const TYPES = { stocks: 'Acciones', bonds: 'Bonos', crypto: 'Cripto', funds: 'Fondos', real_estate: 'Inmuebles', forex: 'Forex', commodities: 'Commodities', other: 'Otro' }
const PIE_COLORS = ['#1a56db','#0e9f6e','#7e3af2','#ff5a1f','#f05252','#fbbf24','#06b6d4','#84cc16']
const EMPTY = { name: '', type: 'stocks', symbol: '', quantity: '', purchase_price: '', current_price: '', amount_invested: '', current_value: '', purchase_date: new Date().toISOString().split('T')[0], platform: '', notes: '' }

export default function Investments() {
  const [investments, setInvestments] = useState([])
  const [portfolio, setPortfolio] = useState({})
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [priceModal, setPriceModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [priceForm, setPriceForm] = useState({ current_price: '', current_value: '' })

  const load = async () => {
    try {
      const [inv, port] = await Promise.all([investmentsAPI.getAll(), investmentsAPI.getPortfolio()])
      setInvestments(inv.data); setPortfolio(port.data)
    } catch { toast.error('Error cargando inversiones') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editing) { await investmentsAPI.update(editing.id, form); toast.success('Actualizada') }
      else { await investmentsAPI.create(form); toast.success('Inversión registrada') }
      setModal(false); load()
    } catch (err) { toast.error(err.message) }
  }

  const handlePriceUpdate = async (e) => {
    e.preventDefault()
    try {
      await investmentsAPI.update(editing.id, { ...editing, ...priceForm })
      toast.success('Precio actualizado'); setPriceModal(false); load()
    } catch (err) { toast.error(err.message) }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar esta inversión?')) return
    try { await investmentsAPI.delete(id); toast.success('Eliminada'); load() }
    catch (err) { toast.error(err.message) }
  }

  if (loading) return <div className="empty-state"><div className="loading-spinner" /></div>

  const pieData = (portfolio.by_type || []).map(t => ({ name: TYPES[t.type] || t.type, value: +t.total_value || 0 }))

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Inversiones</h1><p className="page-subtitle">Portafolio y seguimiento de rendimientos</p></div>
        <button className="btn-primary" onClick={() => { setEditing(null); setForm(EMPTY); setModal(true) }}>+ Nueva Inversión</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <StatCard title="Total Invertido" value={fmt(portfolio.total_invested)} icon="💰" color="primary" />
        <StatCard title="Valor Actual" value={fmt(portfolio.total_value)} icon="📈" color={portfolio.total_gain >= 0 ? 'success' : 'danger'} />
        <StatCard title="Ganancia/Pérdida" value={fmt(portfolio.total_gain)} icon="⚡" color={portfolio.total_gain >= 0 ? 'success' : 'danger'} />
        <StatCard title="ROI Total" value={fmtPct(portfolio.roi_pct)} icon="🎯" color={portfolio.roi_pct >= 0 ? 'success' : 'danger'} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="table-container">
          <div style={{ padding: '1rem 1rem 0' }}><strong>Portafolio</strong></div>
          <table className="table">
            <thead><tr><th>Nombre</th><th>Tipo</th><th>Invertido</th><th>Valor</th><th>ROI</th><th></th></tr></thead>
            <tbody>
              {investments.map(inv => (
                <tr key={inv.id}>
                  <td>
                    <div style={{ fontWeight: 500 }}>{inv.name}</div>
                    {inv.symbol && <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{inv.symbol}</div>}
                  </td>
                  <td><span className="badge badge-primary">{TYPES[inv.type]}</span></td>
                  <td>{fmt(inv.amount_invested)}</td>
                  <td>{fmt(inv.current_value)}</td>
                  <td className={inv.roi_pct >= 0 ? 'amount-positive' : 'amount-negative'}>{fmtPct(inv.roi_pct)}</td>
                  <td>
                    <button className="btn-ghost btn-sm" onClick={() => { setEditing(inv); setPriceForm({ current_price: inv.current_price, current_value: inv.current_value }); setPriceModal(true) }}>💹</button>
                    <button className="btn-ghost btn-sm" onClick={() => { setEditing(inv); setForm({ ...inv }); setModal(true) }}>✏️</button>
                    <button className="btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => handleDelete(inv.id)}>🗑️</button>
                  </td>
                </tr>
              ))}
              {investments.length === 0 && <tr><td colSpan="6"><div className="empty-state">Sin inversiones</div></td></tr>}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>Distribución</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart><Pie data={pieData} dataKey="value" cx="50%" cy="50%" outerRadius={75} label={({ name, percent }) => `${name} ${(percent*100).toFixed(0)}%`}>
                {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie><Tooltip formatter={(v) => fmt(v)} /></PieChart>
            </ResponsiveContainer>
          ) : <div className="empty-state"><span>📈</span></div>}
        </div>
      </div>

      {/* Modal Crear/Editar */}
      <Modal isOpen={modal} onClose={() => setModal(false)} title={editing ? 'Editar Inversión' : 'Nueva Inversión'}>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group"><label className="label">Nombre *</label>
              <input className="input-field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group"><label className="label">Tipo</label>
              <select className="select-field" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                {Object.entries(TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="label">Símbolo (ej: AAPL)</label>
              <input className="input-field" value={form.symbol || ''} onChange={e => setForm({ ...form, symbol: e.target.value })} />
            </div>
            <div className="form-group"><label className="label">Cantidad</label>
              <input className="input-field" type="number" step="0.000001" value={form.quantity || ''} onChange={e => setForm({ ...form, quantity: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="label">Monto Invertido ($) *</label>
              <input className="input-field" type="number" step="0.01" value={form.amount_invested} onChange={e => setForm({ ...form, amount_invested: e.target.value })} required />
            </div>
            <div className="form-group"><label className="label">Valor Actual ($)</label>
              <input className="input-field" type="number" step="0.01" value={form.current_value || ''} onChange={e => setForm({ ...form, current_value: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="label">Fecha Compra *</label>
              <input className="input-field" type="date" value={form.purchase_date} onChange={e => setForm({ ...form, purchase_date: e.target.value })} required />
            </div>
            <div className="form-group"><label className="label">Plataforma</label>
              <input className="input-field" value={form.platform || ''} onChange={e => setForm({ ...form, platform: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
            <button type="submit" className="btn-primary">Guardar</button>
          </div>
        </form>
      </Modal>

      {/* Modal Actualizar Precio */}
      <Modal isOpen={priceModal} onClose={() => setPriceModal(false)} title="Actualizar Precio">
        <form onSubmit={handlePriceUpdate}>
          <div className="form-group"><label className="label">Precio Actual ($)</label>
            <input className="input-field" type="number" step="0.0001" value={priceForm.current_price || ''} onChange={e => setPriceForm({ ...priceForm, current_price: e.target.value })} />
          </div>
          <div className="form-group"><label className="label">Valor Total Actual ($)</label>
            <input className="input-field" type="number" step="0.01" value={priceForm.current_value || ''} onChange={e => setPriceForm({ ...priceForm, current_value: e.target.value })} />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={() => setPriceModal(false)}>Cancelar</button>
            <button type="submit" className="btn-primary">Actualizar</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
