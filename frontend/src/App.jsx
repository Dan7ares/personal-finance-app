import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Accounts from './pages/Accounts'
import Transactions from './pages/Transactions'
import Loans from './pages/Loans'
import Investments from './pages/Investments'
import Budget from './pages/Budget'
import SavingsGoals from './pages/SavingsGoals'
import Reports from './pages/Reports'
import Calculators from './pages/Calculators'

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/cuentas" element={<Accounts />} />
        <Route path="/transacciones" element={<Transactions />} />
        <Route path="/prestamos" element={<Loans />} />
        <Route path="/inversiones" element={<Investments />} />
        <Route path="/presupuesto" element={<Budget />} />
        <Route path="/ahorros" element={<SavingsGoals />} />
        <Route path="/reportes" element={<Reports />} />
        <Route path="/calculadoras" element={<Calculators />} />
      </Routes>
    </Layout>
  )
}

export default App
