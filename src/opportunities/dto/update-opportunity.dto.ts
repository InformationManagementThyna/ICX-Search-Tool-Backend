export class UpdateOpportunityDto {
  title?: string;
  description?: string;
  programme?: string;
  status?: string;
  is_remote?: boolean;
  earliest_start_date?: string; // ISO
  latest_end_date?: string;
  available_slots?: number;
  applications_count?: number;
  city_name?: string;
  // Add any custom local-only fields if needed
}
