import { Settings as SettingsIcon, User, Building2, Newspaper, Info, ExternalLink } from 'lucide-react'
import { usePersona } from '../store/persona'
import { useQueryClient } from '@tanstack/react-query'

const PERSONA_META = {
  agent: {
    label: 'Agent View',
    description:
      'Access your personal performance metrics, benchmark comparisons, and individualised analytics.',
    color: 'bg-blue-100 text-blue-700',
    Icon: User,
  },
  agency: {
    label: 'Agency View',
    description:
      'View aggregated agency-level metrics and compare your agency against peer benchmarks.',
    color: 'bg-green-100 text-green-700',
    Icon: Building2,
  },
  media: {
    label: 'Media Portal',
    description:
      'Access aggregated, anonymised market statistics suitable for publication and press releases.',
    color: 'bg-purple-100 text-purple-700',
    Icon: Newspaper,
  },
}

export default function Settings() {
  const { persona, setPersona } = usePersona()
  const queryClient = useQueryClient()

  function handlePersonaSwitch(type: 'agent' | 'agency' | 'media') {
    setPersona(type)
    queryClient.invalidateQueries()
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-2 mb-8">
        <SettingsIcon size={22} className="text-gray-500" />
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
      </div>

      {/* Persona section */}
      <section className="mb-8">
        <h2 className="text-base font-bold text-gray-900 mb-1">Demo Persona</h2>
        <p className="text-sm text-gray-500 mb-4">
          Switch your persona to explore different views of the platform. Each persona controls
          what data and features are visible.
        </p>

        <div className="grid grid-cols-1 gap-3">
          {(Object.entries(PERSONA_META) as Array<[keyof typeof PERSONA_META, typeof PERSONA_META[keyof typeof PERSONA_META]]>).map(
            ([type, meta]) => {
              const isActive = persona.type === type
              return (
                <button
                  key={type}
                  onClick={() => handlePersonaSwitch(type)}
                  className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left
                    ${isActive
                      ? 'border-reiq-red bg-red-50'
                      : 'border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50'
                    }`}
                >
                  <div className={`p-2.5 rounded-lg ${meta.color}`}>
                    <meta.Icon size={20} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900">{meta.label}</span>
                      {isActive && (
                        <span className="text-xs px-2 py-0.5 bg-reiq-red text-white rounded-full font-medium">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{meta.description}</p>
                  </div>
                </button>
              )
            }
          )}
        </div>
      </section>

      {/* Current persona info */}
      <section className="mb-8">
        <h2 className="text-base font-bold text-gray-900 mb-3">Current Session</h2>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Persona Type</span>
            <span className="font-semibold text-gray-900 capitalize">{persona.type}</span>
          </div>
          {persona.agentName && (
            <div className="flex justify-between text-sm border-t border-gray-50 pt-3">
              <span className="text-gray-500">Agent Name</span>
              <span className="font-semibold text-gray-900">{persona.agentName}</span>
            </div>
          )}
          {persona.agencyName && (
            <div className="flex justify-between text-sm border-t border-gray-50 pt-3">
              <span className="text-gray-500">Agency</span>
              <span className="font-semibold text-gray-900">{persona.agencyName}</span>
            </div>
          )}
          {persona.agentId && (
            <div className="flex justify-between text-sm border-t border-gray-50 pt-3">
              <span className="text-gray-500">Agent ID</span>
              <span className="font-mono text-xs text-gray-600">{persona.agentId}</span>
            </div>
          )}
          {persona.agencyId && (
            <div className="flex justify-between text-sm border-t border-gray-50 pt-3">
              <span className="text-gray-500">Agency ID</span>
              <span className="font-mono text-xs text-gray-600">{persona.agencyId}</span>
            </div>
          )}
        </div>
      </section>

      {/* About */}
      <section>
        <h2 className="text-base font-bold text-gray-900 mb-3">About</h2>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-reiq-red rounded-lg flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              R
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">REIQ Property Insights</p>
              <p className="text-xs text-gray-500 mt-0.5">Demo Application — Databricks Platform</p>
              <div className="flex items-start gap-2 mt-3 p-3 bg-red-50 rounded-lg">
                <Info size={14} className="text-reiq-red flex-shrink-0 mt-0.5" />
                <p className="text-xs text-gray-700">
                  This demo uses <strong>synthetic data</strong> generated to illustrate REIQ's
                  unique data capability — the only Queensland organisation capturing both listing
                  and final sale prices from the same transaction form.
                </p>
              </div>
              <a
                href="https://www.reiq.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-reiq-red font-medium mt-3 hover:underline"
              >
                reiq.com <ExternalLink size={11} />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
