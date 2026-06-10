import type { MonthlyPriceDelta, MonthlyTOM, MarketSummary, AgentMetrics, AgentBenchmark, BuyerOrigin, BuyerSummary, FinanceShare, AppraisalTrend } from '../types';

const BASE = '/api';

function getPersonaHeaders(): Record<string, string> {
  const raw = sessionStorage.getItem('reiq_persona');
  if (!raw) return {};
  const persona = JSON.parse(raw);
  const headers: Record<string, string> = { 'X-Demo-Persona': persona.type };
  if (persona.agentId) headers['X-Demo-Agent-Id'] = persona.agentId;
  if (persona.agencyId) headers['X-Demo-Agency-Id'] = persona.agencyId;
  return headers;
}

async function get<T>(path: string, params?: Record<string, string | undefined>): Promise<T> {
  const url = new URL(BASE + path, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([k, v]) => { if (v) url.searchParams.set(k, v); });
  }
  const res = await fetch(url.toString(), { headers: getPersonaHeaders() });
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  return res.json();
}

export interface FilterParams {
  date_from?: string;
  date_to?: string;
  property_type?: string;
  lga?: string;
  suburb?: string;
}

export const api = {
  market: {
    priceDelta: (f: FilterParams) => get<{ monthly: MonthlyPriceDelta[] }>('/market/price-delta', f as Record<string, string | undefined>),
    timeOnMarket: (f: FilterParams) => get<{ monthly: MonthlyTOM[] }>('/market/time-on-market', f as Record<string, string | undefined>),
    summary: () => get<{ current: MarketSummary; previous: Partial<MarketSummary> }>('/market/summary'),
  },
  agent: {
    metrics: () => get<{ monthly: AgentMetrics[] }>('/agent/me/metrics'),
    benchmark: () => get<AgentBenchmark>('/agent/me/benchmark'),
    list: (agencyId?: string) => get<{ agents: AgentMetrics[] }>('/agent/list', agencyId ? { agency_id: agencyId } : undefined),
  },
  agency: {
    metrics: (id: string) => get<{ monthly: AgentMetrics[] }>(`/agency/${id}/metrics`),
    benchmark: (id: string) => get<AgentBenchmark>(`/agency/${id}/benchmark`),
    list: () => get<{ agencies: { id: string; name: string }[] }>('/agency/list'),
  },
  purchaser: {
    origins: (f: FilterParams) => get<{ origins: BuyerOrigin[] }>('/purchaser/origins', f as Record<string, string | undefined>),
    summary: (f: FilterParams) => get<BuyerSummary>('/purchaser/summary', f as Record<string, string | undefined>),
  },
  finance: {
    share: (f: FilterParams) => get<FinanceShare>('/finance/share', f as Record<string, string | undefined>),
  },
  appraisals: {
    trends: (f: FilterParams) => get<{ monthly: AppraisalTrend[] }>('/appraisals/trends', f as Record<string, string | undefined>),
  },
  media: {
    summary: (params?: Record<string, string>) => get<MarketSummary>('/media/summary', params),
  },
};

// Re-export types that consumers may need alongside the client
export type { MonthlyPriceDelta, MonthlyTOM, MarketSummary, AgentBenchmark, BuyerSummary, FinanceShare, AppraisalTrend };
