// simple DTOs / interfaces for the response

export interface PersonSummary {
  id: number | string;
  first_name?: string;
  last_name?: string;
  email?: string;
}

export interface OpportunitySummary {
  id?: number | string;
  program?: string;
  title?: string;
  host_lc?: { id?: number | string; name?: string };
}

export interface ExchangeSummary {
  application_id?: number | string;
  status?: string;
  start_date?: string;
  end_date?: string;
  opportunity?: OpportunitySummary;
}

export interface EpSearchResult {
  found: boolean;
  person?: PersonSummary;
  exchanges?: ExchangeSummary[];
  message?: string;
}
