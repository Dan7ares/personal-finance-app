import { useState } from 'react'
import Sidebar from './Sidebar'

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="main-content" style={{ flex: 1 }}>
        {/* Mobile header */}
        <div
          className="flex items-center gap-3 mb-4 md:hidden"
          style={{ padding: '0.75rem 0', borderBottom: '1px solid #e5e7eb' }}
        >
          <button
            onClick={() => setSidebarOpen(true)}
            style={{
              background: 'none', border: 'none', fontSize: '1.5rem',
              cursor: 'pointer', padding: '0.25rem', lineHeight: 1
            }}
          >
            ☰
          </button>
          <span style={{ fontWeight: 700, fontSize: '1.125rem' }}>💰 FinanzasApp</span>
        </div>

        {children}
      </main>
    </div>
  )
}
