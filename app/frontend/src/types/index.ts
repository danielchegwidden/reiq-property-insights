export interface MonthlyPriceDelta {
  year_month: string;
  property_type: string;
  median_price_delta_pct: number;
  p25: number;
  p75: number;
  transaction_count: number;
  median_list_price: number;
  median_sale_price: number;
}

export interface MonthlyTOM {
  year_month: string;
  median_dom: number;
  p25_dom: number;
  p75_dom: number;
  transaction_count: number;
}

export interface MarketSummary {
  median_price_delta_pct: number;
  median_days_on_market: number;
  finance_share_pct: number;
  total_transactions: number;
}

export interface AgentMetrics {
  year_month: string;
  property_type: string;
  transaction_type: string;
  transaction_count: number;
  median_price_delta_pct: number;
  median_days_on_market: number;
  finance_share_pct: number;
  peer_percentile_tom: number;
  peer_percentile_price_delta: number;
}

export interface AgentBenchmark {
  agent: {
    lga: string;
    property_type: string;
    avg_price_delta_pct: number;
    avg_dom: number;
    total_transactions: number;
    tom_percentile: number;
    delta_percentile: number;
  };
  peers: {
    peer_median_price_delta: number;
    peer_p25_price_delta: number;
    peer_p75_price_delta: number;
    peer_median_dom: number;
    peer_p25_dom: number;
    peer_p75_dom: number;
    peer_count: number;
  };
}

export interface BuyerOrigin {
  purchaser_state: string;
  purchaser_postcode: string;
  buyer_count: number;
  median_price: number;
  finance_share_pct: number;
}

export interface BuyerSummary {
  qld_pct: number;
  nsw_pct: number;
  vic_pct: number;
  other_state_pct: number;
  overseas_pct: number;
}

export interface FinanceShare {
  financed_pct: number;
  cash_pct: number;
  monthly: Array<{ year_month: string; finance_share_pct: number }>;
}

export interface AppraisalTrend {
  year_month: string;
  appraisal_count: number;
  wow_change_pct: number;
}

export interface Persona {
  type: 'agent' | 'agency' | 'media';
  agentId?: string;
  agentName?: string;
  agencyId?: string;
  agencyName?: string;
}

export interface PropertyType {
  value: string;
  label: string;
}

export const PROPERTY_TYPES: PropertyType[] = [
  { value: 'residential_sale', label: 'Residential Sale' },
  { value: 'residential_pm', label: 'Residential PM' },
  { value: 'rural_sale', label: 'Rural Sale' },
  { value: 'commercial_sale', label: 'Commercial Sale' },
  { value: 'commercial_lease', label: 'Commercial Lease' },
  { value: 'buyers_agency', label: "Buyer's Agency" },
];

export const QLD_LGAS = [
  'Brisbane City', 'Gold Coast City', 'Sunshine Coast', 'Noosa',
  'Cairns', 'Townsville City', 'Toowoomba', 'Ipswich City',
];
