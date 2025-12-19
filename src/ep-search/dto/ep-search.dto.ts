// src/ep-search/dto/ep-search.dto.ts
export interface PersonSummary {
  id: string | number;
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  email?: string | null;
}

export interface OpportunitySummary {
  id?: string | number;
  title?: string | null;
  organisation?: { id?: string | number; name?: string | null } | null;
  host_lc?: { id?: string | number; name?: string | null } | null;
}

export interface SlotSummary {
  id?: string | number;
  title?: string | null;
  start_date?: string | null;
  end_date?: string | null;
}

export interface ExchangeSummary {
  application_id?: string | number;
  id?: string | number;
  created_at?: string | null;
  current_status?: string | null;
  status?: string | null;
  experience_start_date?: string | null;
  experience_end_date?: string | null;
  date_matched?: string | null;
  date_approved?: string | null;
  date_realized?: string | null;
  matched_or_rejected_at?: string | null;
  host_lc?: { id?: string | number; name?: string | null } | null;
  host_lc_name?: string | null;
  meta?: any | null;
  opportunity?: OpportunitySummary | null;
  slot?: SlotSummary | null;
  person?: PersonSummary | null;
}

export interface EpSearchResult {
  found: boolean;
  person?: PersonSummary | null;
  exchanges?: ExchangeSummary[];
  message?: string | null;
}
