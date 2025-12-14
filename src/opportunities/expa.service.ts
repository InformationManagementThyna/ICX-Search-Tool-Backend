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
   * Note: EXPA's GraphQL endpoint often scopes results to the token's LC,
   * so we do not rely on branch filters here (they can differ by API version).
   *
   * token param is optional; if not provided we fall back to ADMIN_TOKEN env.
   */
  async fetchOpportunitiesForLC(lcId?: number, token?: string) {
    const endpoint = this.config.get<string>('EXPA_ENDPOINT');
    if (!endpoint) throw new Error('EXPA_ENDPOINT not configured.');

    const bearer = token || this.config.get<string>('ADMIN_TOKEN') || '';

    const query = `
query {
  opportunities {
    data {
      id
      title
      description
      status
      remote_opportunity
      earliest_start_date
      latest_end_date
      available_openings
      applicants_count
      programme { id }
      city { id name }
      branch { id name }
      available_slots { id openings start_date end_date }
      managers { id }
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
              // include Bearer prefix; EXPA expects "Bearer <token>"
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
