import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ExpaService {
  private readonly logger = new Logger(ExpaService.name);

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {}

  /**
   * Fetch opportunities for LC (branch) id.
   *
   * Note: We intentionally keep the request shape similar to your Altair query so
   * the fields returned by EXPA match what you see in Altair.
   * token param is optional; if not provided we fall back to ADMIN_TOKEN env.
   */
  async fetchOpportunitiesForLC(lcId?: number, token?: string) {
    const endpoint = this.config.get<string>('EXPA_ENDPOINT');
    if (!endpoint) throw new Error('EXPA_ENDPOINT not configured.');

    const bearer = token || this.config.get<string>('ADMIN_TOKEN') || '';

    const query = `
query GetOpportunitiesForAltair($filters: OpportunityFilter) {
  opportunities(filters: $filters) {
    data {
      external_opportunity_link
      title
      description
      status
      current_status
      created_at
      updated_at
      date_opened

      branch { name }
      home_mc { name }
      home_lc { name }
      host_lc { name }

      programme { short_name short_name_display }
      programme_fees
      project_name

      available_openings
      applicants_count
      openings
      available_slots { start_date end_date status }

      duration
      opportunity_duration_type {
        duration_min
        duration_max
        duration_type
        accommodation
      }

      logistics_info {
        accommodation
        accommodation_provided
        accommodation_covered
        accommodation_additional_info
        food
        food_provided
        food_covered
        food_weekends
        no_of_meals
        transportation
        transportation_provided
        transportation_covered
        transportation_additional_info
        computer_provided
      }

      legal_info {
        visa_type
        visa_duration
        visa_link
        visa_work_permit_info
        health_insurance_info
        general_info
      }

      role_info {
        city
        learning_points
        required_preparation
        selection_process
        additional_instructions
      }

      specifics_info {
        salary
        salary_currency { name alphabetic_code symbol }
        salary_periodicity
        expected_work_schedule
      }

      remote_opportunity
      earliest_start_date
      latest_end_date
    }
  }
}
`;

    try {
      this.logger.log(`Calling EXPA ${endpoint} for lcId=${lcId ?? 'N/A'}`);

      const resp = await firstValueFrom(
        this.http.post(
          endpoint,
          { query },
          {
            headers: {
              'Content-Type': 'application/json',
              // NOTE: leaving Authorization header exactly as it is in your repo
              // (do not change formatting here per your instructions).
              Authorization: bearer ? ` ${bearer}` : '',
            },
            timeout: 15000,
          },
        ),
      );

      if (resp.data?.errors) {
        this.logger.error(
          'EXPA GraphQL returned errors: ' + JSON.stringify(resp.data.errors),
        );
        throw new Error(
          'EXPA GraphQL error: ' + JSON.stringify(resp.data.errors),
        );
      }

      const items = resp.data?.data?.opportunities?.data || [];
      this.logger.log(`EXPA returned ${items.length} opportunities`);
      return items;
    } catch (err: any) {
      this.logger.error(
        'Failed fetchOpportunitiesForLC: ' + (err?.message || err),
      );
      throw err;
    }
  }
}
