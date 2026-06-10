import { useState, useRef, useEffect } from 'react'
import { User, Building2, Newspaper, ChevronUp } from 'lucide-react'
import { usePersona } from '../store/persona'
import { useQueryClient } from '@tanstack/react-query'

interface PersonaOption {
  type: 'agent' | 'agency' | 'media'
  label: string
  description: string
  Icon: React.ElementType
  badgeColor: string
  badgeBg: string
}

const PERSONA_OPTIONS: PersonaOption[] = [
  {
    type: 'agent',
    label: 'Agent View',
    description: 'Sarah Johnson, Paddington Property Group',
    Icon: User,
    badgeColor: 'text-blue-700',
    badgeBg: 'bg-blue-100',
  },
  {
    type: 'agency',
    label: 'Agency View',
    description: 'Paddington Property Group',
    Icon: Building2,
    badgeColor: 'text-green-700',
    badgeBg: 'bg-green-100',
  },
  {
    type: 'media',
    label: 'Media Portal',
    description: 'Aggregated data access',
    Icon: Newspaper,
    badgeColor: 'text-purple-700',
    badgeBg: 'bg-purple-100',
  },
]

const PERSONA_BADGE: Record<string, { color: string; bg: string }> = {
  agent: { color: 'text-blue-700', bg: 'bg-blue-100' },
  agency: { color: 'text-green-700', bg: 'bg-green-100' },
  media: { color: 'text-purple-700', bg: 'bg-purple-100' },
}

interface PersonaSelectorProps {
  isOpen: boolean
}

export default function PersonaSelector({ isOpen }: PersonaSelectorProps) {
  const { persona, setPersona } = usePersona()
  const queryClient = useQueryClient()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const current = PERSONA_OPTIONS.find((p) => p.type === persona.type) ?? PERSONA_OPTIONS[0]
  const badge = PERSONA_BADGE[persona.type]

  function handleSelect(type: 'agent' | 'agency' | 'media') {
    setPersona(type)
    queryClient.invalidateQueries()
    setDropdownOpen(false)
  }

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div ref={ref} className="relative">
      {/* Floating dropdown above */}
      {dropdownOpen && (
        <div className="absolute bottom-full left-2 right-2 mb-2 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
          {PERSONA_OPTIONS.map((opt) => {
            const isActive = opt.type === persona.type
            return (
              <button
                key={opt.type}
                onClick={() => handleSelect(opt.type)}
                className={`w-full flex items-start gap-3 px-4 py-3 text-left transition-colors
                  ${isActive ? 'bg-gray-50' : 'hover:bg-gray-50'}`}
              >
                <div className={`mt-0.5 p-1.5 rounded-lg ${opt.badgeBg}`}>
                  <opt.Icon size={14} className={opt.badgeColor} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-900">{opt.label}</span>
                    {isActive && (
                      <span className="text-xs px-1.5 py-0.5 bg-reiq-red text-white rounded-full">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5 truncate">{opt.description}</p>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {/* Trigger button */}
      <button
        onClick={() => setDropdownOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-reiq-navy-light transition-colors"
        title={!isOpen ? `${current.label} — click to switch` : undefined}
      >
        <div className={`flex-shrink-0 p-1.5 rounded-lg ${badge.bg}`}>
          <current.Icon size={14} className={badge.color} />
        </div>
        {isOpen && (
          <>
            <div className="flex-1 min-w-0 text-left">
              <div className="text-xs font-semibold text-white truncate">{current.label}</div>
              <div className="text-xs text-gray-400 truncate">{current.description}</div>
            </div>
            <ChevronUp
              size={14}
              className={`flex-shrink-0 text-gray-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
            />
          </>
        )}
      </button>
    </div>
  )
}
