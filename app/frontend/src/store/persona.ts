import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Persona } from '../types';

const DEMO_PERSONAS: Record<string, Persona> = {
  agent: {
    type: 'agent',
    agentId: 'f4a19e8a-a653-4c9e-8d89-3d7da9c9622b',
    agentName: 'Melissa Ashley',
    agencyId: '9fef9565-6932-49cd-a00b-c6e42ffad10a',
    agencyName: 'Sandoval Real Estate',
  },
  agency: {
    type: 'agency',
    agencyId: '9fef9565-6932-49cd-a00b-c6e42ffad10a',
    agencyName: 'Sandoval Real Estate',
  },
  media: {
    type: 'media',
    agentName: 'Media User',
  },
};

interface PersonaState {
  persona: Persona;
  setPersona: (type: 'agent' | 'agency' | 'media') => void;
}

export const usePersona = create<PersonaState>()(
  persist(
    (set) => ({
      persona: DEMO_PERSONAS.agent,
      setPersona: (type) => {
        const p = DEMO_PERSONAS[type];
        sessionStorage.setItem('reiq_persona', JSON.stringify(p));
        set({ persona: p });
      },
    }),
    {
      name: 'reiq-persona',
      onRehydrateStorage: () => (state) => {
        // Sync persisted persona to sessionStorage so API headers are set on fresh loads
        if (state) {
          sessionStorage.setItem('reiq_persona', JSON.stringify(state.persona));
        }
      },
    }
  )
);
