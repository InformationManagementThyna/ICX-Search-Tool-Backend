// src/opportunities/expa.service.ts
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

  async fetchOpportunitiesForLC(lcId?: number, token?: string) {
    const endpoint = this.config.get<string>('EXPA_ENDPOINT');
    if (!endpoint) throw new Error('EXPA_ENDPOINT not configured.');

    const bearer = token || this.config.get<string>('ADMIN_TOKEN') || '';

    const query = `
query Opportunities(
  $page: Int,
  $count: Int,
  $filters: OpportunityFilter,
  $q: String,
  $sort: String
) {
  opportunities(
    page: $page
    per_page: $count
    q: $q
    filters: $filters
    sort: $sort
  ) {
    data {
      id
      title
      status
      current_status
      experience_type
      created_at
      updated_at
      date_opened
      earliest_start_date
      latest_end_date
      applications_close_date
      duration
      openings
      applicants_count
      remote_opportunity

      branch {
        name
        company {
          id
          name
          organisation_type {
            id
            name
          }
        }
      }

      managers {
        id
        profile_photo
        full_name
        aiesec_email
        email
      }

      programmes {
        id
        short_name_display
        short_name
      }

      sub_product {
        id
        name
      }

      opportunity_duration_type {
        duration_type
      }

      backgrounds {
        id
        constant_name
      }

      languages {
        id
        constant_name
      }

      sdg_info {
        id
        sdg_target {
          id
          target
          target_id
          parent {
            id
            sdg_goal_no
            short_name
          }
        }
      }

      home_lc { name }
      home_mc { name }
      host_lc { name }

      tag_lists {
        id
        name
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

      logistics_info {
        accommodation
        accommodation_provided
        accommodation_covered
        food
        food_provided
        food_covered
        transportation
        transportation_provided
        transportation_covered
        computer_provided
      }

      legal_info {
        visa_type
        visa_duration
        visa_link
        health_insurance_info
        general_info
      }

      programme { short_name short_name_display }
      programme_fees
      project_name
      external_opportunity_link
      available_openings
      available_slots { start_date end_date status }
    }
    paging {
      total_pages
      current_page
      total_items
    }
  }
}
`;

    const variables = {
      page: 1,
      count: 1000,
      filters: {},
      q: '',
      sort: '',
    };

    try {
      this.logger.log(`Calling EXPA ${endpoint} for lcId=${lcId ?? 'N/A'}`);

      const resp = await firstValueFrom(
        this.http.post(
          endpoint,
          { query, variables },
          {
            headers: {
              'Content-Type': 'application/json',
              Authorization: bearer ? ` ${bearer}` : '',
            },
            timeout: 30000,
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
