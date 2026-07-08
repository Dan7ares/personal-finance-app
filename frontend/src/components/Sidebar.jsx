import { NavLink, useLocation } from 'react-router-dom'

const navItems = [
  { section: 'General' },
  { path: '/', label: 'Dashboard', icon: '🏠' },
  { path: '/cuentas', label: 'Cuentas', icon: '🏦' },
  { path: '/transacciones', label: 'Transacciones', icon: '💳' },
  { section: 'Finanzas' },
  { path: '/prestamos', label: 'Préstamos', icon: '📋' },
  { path: '/inversiones', label: 'Inversiones', icon: '📈' },
  { path: '/presupuesto', label: 'Presupuesto', icon: '📊' },
  { path: '/ahorros', label: 'Metas de Ahorro', icon: '🐷' },
  { section: 'Análisis' },
  { path: '/reportes', label: 'Reportes', icon: '📉' },
  { path: '/calculadoras', label: 'Calculadoras', icon: '🧮' },
]

export default function Sidebar({ isOpen, onClose }) {
  const location = useLocation()

  return (
    <>
      {/* Overlay mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden"
          onClick={onClose}
        />
      )}

      <nav className={`sidebar ${isOpen ? 'open' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo">
          <span style={{ fontSize: '1.5rem' }}>💰</span>
          <span className="sidebar-logo-text">FinanzasApp</span>
        </div>

        {/* Nav items */}
        <div style={{ flex: 1, paddingBottom: '1rem' }}>
          {navItems.map((item, i) => {
            if (item.section) {
              return <div key={i} className="sidebar-section-title">{item.section}</div>
            }
            const isActive = item.path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.path)
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={`sidebar-item ${isActive ? 'active' : ''}`}
                onClick={onClose}
              >
                <span style={{ fontSize: '1rem', lineHeight: 1 }}>{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </div>

        <div className="sidebar-footer">FinanzasApp v1.0.0</div>
      </nav>
    </>
  )
}
