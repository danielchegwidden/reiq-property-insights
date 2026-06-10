import { useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import MarketInsights from './pages/MarketInsights'
import AgentBenchmark from './pages/AgentBenchmark'
import AgencyBenchmark from './pages/AgencyBenchmark'
import BuyerOrigins from './pages/BuyerOrigins'
import FinanceAnalytics from './pages/FinanceAnalytics'
import RentalAppraisals from './pages/RentalAppraisals'
import MediaPortal from './pages/MediaPortal'
import Settings from './pages/Settings'

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <BrowserRouter>
      <div className="flex h-screen overflow-hidden bg-gray-50">
        <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/market" element={<MarketInsights />} />
            <Route path="/agent" element={<AgentBenchmark />} />
            <Route path="/agency" element={<AgencyBenchmark />} />
            <Route path="/buyers" element={<BuyerOrigins />} />
            <Route path="/finance" element={<FinanceAnalytics />} />
            <Route path="/appraisals" element={<RentalAppraisals />} />
            <Route path="/media" element={<MediaPortal />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
