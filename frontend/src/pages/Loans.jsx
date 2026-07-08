import { useState, useEffect } from 'react'
import { loansAPI } from '../services/api'
import Modal from '../components/Modal'
import StatCard from '../components/StatCard'
import toast from 'react-hot-toast'

const fmt = (n) => new Intl.NumberFormat('es-US', { style: 'currency', currency: 'USD' }).format(n || 0)
const LOAN_TYPES = { personal: 'Personal', mortgage: 'Hipoteca', auto: 'Auto', credit_card: 'Tarjeta', student: 'Estudiantil', business: 'Negocio', other: 'Otro' }
function calcPMT(p, r, n) { if (r === 0) return p / n; const mr = r / 100 / 12; return p * (mr * Math.pow(1 + mr, n)) / (Math.pow(1 + mr, n) - 1) }
const EMPTY_FORM = { name: '', type: 'personal', principal: '', interest_rate: '', term_months: '', start_date: new Date().toISOString().split('T')[0], lender: '', notes: '' }

export default function Loans() {
  const [loans, setLoans] = useState([])
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [detailModal, setDetailModal] = useState(false)
  const [paymentModal, setPaymentModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [selected, setSelected] = useState(null)
  const [loanDetail, setLoanDetail] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [payForm, setPayForm] = useState({ amount: '', payment_date: new Date().toISOString().split('T')[0], notes: '' })

  const load = async () => {
    try {
      const [l, s] = await Promise.all([loansAPI.getAll(), loansAPI.getStats()])
      setLoans(l.data); setStats(s.data)
    } catch { toast.error('Error cargando préstamos') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const preview_pmt = form.principal && form.interest_rate && form.term_months
    ? calcPMT(+form.principal, +form.interest_rate, +form.term_months) : null

  const openDetail = async (loan) => {
    try {
      const res = await loansAPI.getById(loan.id)
      setLoanDetail(res.data); setDetailModal(true)
    } catch { toast.error('Error cargando detalle') }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editing) { await loansAPI.update(editing.id, form); toast.success('Préstamo actualizado') }
      else { await loansAPI.create(form); toast.success('Préstamo creado') }
      setModal(false); load()
    } catch (err) { toast.error(err.message) }
  }

  const handlePayment = async (e) => {
    e.preventDefault()
    try {
      await loansAPI.addPayment(selected.id, payForm)
      toast.success('Pago registrado')
      setPaymentModal(false); load()
    } catch (err) { toast.error(err.message) }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar este préstamo?')) return
    try { await loansAPI.delete(id); toast.success('Eliminado'); load() }
    catch (err) { toast.error(err.message) }
  }

  if (loading) return <div className="empty-state"><div className="loading-spinner" /></div>

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Préstamos</h1><p className="page-subtitle">Gestión de deudas y amortizaciones</p></div>
        <button className="btn-primary" onClick={() => { setEditing(null); setForm(EMPTY_FORM); setModal(true) }}>+ Nuevo Préstamo</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <StatCard title="Préstamos Activos" value={stats?.loans_count || 0} icon="📋" color="primary" />
        <StatCard title="Deuda Total" value={fmt(stats?.total_debt)} icon="💰" color="danger" />
        <StatCard title="Cuotas Mensuales" value={fmt(stats?.total_monthly_payments)} icon="📅" color="warning" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: '1rem' }}>
        {loans.map(loan => (
          <div key={loan.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <div>
                <div style={{ fontWeight: 600 }}>{loan.name}</div>
                {loan.lender && <div style={{ fontSize: '0.8125rem', color: '#6b7280' }}>{loan.lender}</div>}
              </div>
              <span className="badge badge-primary">{LOAN_TYPES[loan.type]}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.75rem', fontSize: '0.875rem' }}>
              <div><span style={{ color: '#6b7280' }}>Capital:</span> {fmt(loan.principal)}</div>
              <div><span style={{ color: '#6b7280' }}>Tasa:</span> {loan.interest_rate}% anual</div>
              <div><span style={{ color: '#6b7280' }}>Plazo:</span> {loan.term_months} meses</div>
              <div><span style={{ color: '#6b7280' }}>Cuota:</span> <strong>{fmt(loan.monthly_payment)}</strong></div>
            </div>
            <div style={{ marginBottom: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '0.25rem' }}>
                <span style={{ color: '#6b7280' }}>Pagado</span>
                <span>{loan.progress_pct}%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${loan.progress_pct}%`, background: '#0e9f6e' }} />
              </div>
            </div>
            <div style={{ fontSize: '0.875rem', marginBottom: '0.875rem' }}>
              <span style={{ color: '#6b7280' }}>Saldo restante: </span>
              <strong style={{ color: '#dc2626' }}>{fmt(loan.remaining_balance)}</strong>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button className="btn-secondary btn-sm" onClick={() => openDetail(loan)}>📋 Detalle</button>
              <button className="btn-success btn-sm" onClick={() => { setSelected(loan); setPayForm({ ...payForm, amount: loan.monthly_payment }); setPaymentModal(true) }}>💵 Pago</button>
              <button className="btn-ghost btn-sm" onClick={() => { setEditing(loan); setForm({ ...loan }); setModal(true) }}>✏️</button>
              <button className="btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => handleDelete(loan.id)}>🗑️</button>
            </div>
          </div>
        ))}
        {loans.length === 0 && (
          <div className="empty-state" style={{ gridColumn: '1/-1' }}>
            <span className="empty-state-icon">📋</span>
            <p className="empty-state-text">Sin préstamos registrados</p>
          </div>
        )}
      </div>

      {/* Modal Crear/Editar */}
      <Modal isOpen={modal} onClose={() => setModal(false)} title={editing ? 'Editar Préstamo' : 'Nuevo Préstamo'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group"><label className="label">Nombre *</label>
            <input className="input-field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="form-row">
            <div className="form-group"><label className="label">Tipo</label>
              <select className="select-field" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                {Object.entries(LOAN_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="label">Prestamista</label>
              <input className="input-field" value={form.lender || ''} onChange={e => setForm({ ...form, lender: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="label">Capital ($) *</label>
              <input className="input-field" type="number" step="0.01" value={form.principal} onChange={e => setForm({ ...form, principal: e.target.value })} required />
            </div>
            <div className="form-group"><label className="label">Tasa Anual (%) *</label>
              <input className="input-field" type="number" step="0.01" value={form.interest_rate} onChange={e => setForm({ ...form, interest_rate: e.target.value })} required />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="label">Plazo (meses) *</label>
              <input className="input-field" type="number" value={form.term_months} onChange={e => setForm({ ...form, term_months: e.target.value })} required />
            </div>
            <div className="form-group"><label className="label">Fecha Inicio *</label>
              <input className="input-field" type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} required />
            </div>
          </div>
          {preview_pmt && (
            <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '0.5rem', padding: '0.75rem', marginBottom: '1rem', fontSize: '0.875rem' }}>
              💡 Cuota mensual estimada: <strong style={{ color: '#0369a1' }}>{fmt(preview_pmt)}</strong>
            </div>
          )}
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
            <button type="submit" className="btn-primary">Guardar</button>
          </div>
        </form>
      </Modal>

      {/* Modal Detalle/Amortización */}
      <Modal isOpen={detailModal} onClose={() => setDetailModal(false)} title="Tabla de Amortización" size="lg">
        {loanDetail && (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead><tr><th>Mes</th><th>Cuota</th><th>Capital</th><th>Interés</th><th>Saldo</th></tr></thead>
              <tbody>
                {loanDetail.amortization_table?.map(row => (
                  <tr key={row.month}>
                    <td>{row.month}</td>
                    <td>{fmt(row.payment)}</td>
                    <td className="amount-positive">{fmt(row.principal)}</td>
                    <td className="amount-negative">{fmt(row.interest)}</td>
                    <td>{fmt(row.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      {/* Modal Pago */}
      <Modal isOpen={paymentModal} onClose={() => setPaymentModal(false)} title="Registrar Pago">
        <form onSubmit={handlePayment}>
          <div className="form-group"><label className="label">Monto ($) *</label>
            <input className="input-field" type="number" step="0.01" value={payForm.amount} onChange={e => setPayForm({ ...payForm, amount: e.target.value })} required />
          </div>
          <div className="form-group"><label className="label">Fecha *</label>
            <input className="input-field" type="date" value={payForm.payment_date} onChange={e => setPayForm({ ...payForm, payment_date: e.target.value })} required />
          </div>
          <div className="form-group"><label className="label">Notas</label>
            <input className="input-field" value={payForm.notes} onChange={e => setPayForm({ ...payForm, notes: e.target.value })} />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={() => setPaymentModal(false)}>Cancelar</button>
            <button type="submit" className="btn-success">Registrar Pago</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
