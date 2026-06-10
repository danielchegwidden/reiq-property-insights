import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  TrendingUp,
  User,
  Building2,
  MapPin,
  CreditCard,
  ClipboardList,
  Newspaper,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import PersonaSelector from './PersonaSelector'

interface SidebarProps {
  isOpen: boolean
  onToggle: () => void
}

const NAV_ITEMS = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/market', icon: TrendingUp, label: 'Market Insights' },
  { path: '/agent', icon: User, label: 'Agent Benchmark' },
  { path: '/agency', icon: Building2, label: 'Agency Benchmark' },
  { path: '/buyers', icon: MapPin, label: 'Buyer Origins' },
  { path: '/finance', icon: CreditCard, label: 'Finance' },
  { path: '/appraisals', icon: ClipboardList, label: 'Appraisals' },
  { path: '/media', icon: Newspaper, label: 'Media Portal' },
  { path: '/settings', icon: Settings, label: 'Settings' },
]

export default function Sidebar({ isOpen, onToggle }: SidebarProps) {
  const location = useLocation()

  return (
    <aside
      className="flex flex-col bg-reiq-navy text-white transition-all duration-300 ease-in-out flex-shrink-0 relative"
      style={{ width: isOpen ? 240 : 64 }}
    >
      {/* Logo area */}
      <div className="flex items-center px-4 py-5 border-b border-reiq-navy-light overflow-hidden">
        <div className="flex-shrink-0 w-8 h-8 bg-reiq-red rounded-md flex items-center justify-center font-bold text-white text-sm select-none">
          R
        </div>
        {isOpen && (
          <div className="ml-3 overflow-hidden whitespace-nowrap">
            <div className="text-reiq-red font-bold text-lg leading-none tracking-wide">REIQ</div>
            <div className="text-gray-400 text-xs mt-0.5">Property Insights</div>
          </div>
        )}
      </div>

      {/* Navigation links */}
      <nav className="flex-1 py-4 overflow-hidden">
        {NAV_ITEMS.map(({ path, icon: Icon, label }) => {
          const isActive =
            path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)
          return (
            <Link
              key={path}
              to={path}
              title={!isOpen ? label : undefined}
              className={`flex items-center gap-3 mx-2 mb-1 px-3 py-2.5 rounded-lg transition-colors text-sm font-medium
                ${isActive
                  ? 'bg-reiq-red text-white'
                  : 'text-gray-300 hover:bg-reiq-navy-light hover:text-white'
                }`}
            >
              <Icon size={18} className="flex-shrink-0" />
              {isOpen && <span className="overflow-hidden whitespace-nowrap">{label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Persona selector */}
      <div className="border-t border-reiq-navy-light">
        <PersonaSelector isOpen={isOpen} />
      </div>

      {/* Toggle button */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-6 w-6 h-6 bg-reiq-navy border border-reiq-navy-light rounded-full flex items-center justify-center text-gray-300 hover:text-white hover:bg-reiq-navy-light transition-colors z-10 shadow-md"
        aria-label={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
      >
        {isOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
      </button>
    </aside>
  )
}
