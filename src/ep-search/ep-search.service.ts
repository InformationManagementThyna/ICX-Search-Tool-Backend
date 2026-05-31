// src/ep-search/ep-search.service.ts
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom } from 'rxjs';
import {
  EpSearchResult,
  ExchangeSummary,
  PersonSummary,
} from './dto/ep-search.types';

@Injectable()
export class EpSearchService {
  private readonly expaUrl: string;
  private readonly adminToken: string;
  private readonly defaultLcId: number;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    this.expaUrl = this.config.get<string>('EXPA_ENDPOINT')!;
    this.adminToken = this.config.get<string>('ADMIN_TOKEN')!;
    this.defaultLcId = Number(this.config.get<number | string>('LC_ID', 1277));

    if (!this.expaUrl)
      throw new Error('EXPA_ENDPOINT is not set in environment');
    if (!this.adminToken)
      throw new Error('ADMIN_TOKEN is not set in environment');
  }

  async findPersonExchanges(
    personId: number | string,
  ): Promise<EpSearchResult> {
    const query = `
      query AllOpportunityApplication($person_id: Int!, $per_page: Int!) {
        allOpportunityApplication(
          filters: { person_id: $person_id }
          pagination: { per_page: $per_page }
        ) {
          data {
            id
            created_at
            current_status
            status
            experience_start_date
            experience_end_date
            date_matched
            date_approved
            date_realized
            matched_or_rejected_at

            host_lc { id name }
            host_lc_name

            meta {
              host_name
              manager_name
              manager_number
              date_matched
              date_approved
              date_realized
              system_comments
              testimonial
            }

            opportunity {
              id
              title
              organisation { id name }
            }

            slot { id title start_date end_date }

            person { id first_name last_name full_name }
          }

          paging {
            total_items
            total_pages
            current_page
          }
        }
      }
    `;

    const variables = {
      person_id: Number(personId),
      per_page: 500,
    };

    const authHeader =
      this.adminToken.startsWith('Bearer') ||
      this.adminToken.startsWith('bearer')
        ? this.adminToken
        : `${this.adminToken}`;

    try {
      const resp$ = this.http.post(
        this.expaUrl,
        { query, variables },
        {
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json',
          },
        },
      );

      const resp = await lastValueFrom(resp$);
      const body = resp.data;

      if (
        body?.errors &&
        (!body?.data || !body.data.allOpportunityApplication)
      ) {
        throw new InternalServerErrorException({
          message: 'EXPA GraphQL returned errors',
          details: body.errors,
        });
      }

      const apps =
        body?.data?.allOpportunityApplication?.data &&
        Array.isArray(body.data.allOpportunityApplication.data)
          ? body.data.allOpportunityApplication.data
          : [];

      if (!apps.length) {
        return {
          found: false,
          message: `No applications found for person ${personId}`,
        };
      }

      const filtered = apps.filter((app: any) => {
        const host = app?.host_lc ?? app?.opportunity?.host_lc;
        if (!host || host.id == null) return false;
        return Number(host.id) === Number(this.defaultLcId);
      });

      if (!filtered.length) {
        const personFromApp = apps[0]?.person;
        const person: PersonSummary | undefined = personFromApp
          ? {
              id: personFromApp.id,
              first_name: personFromApp.first_name,
              last_name: personFromApp.last_name,
              full_name: personFromApp.full_name,
            }
          : { id: personId };

        return {
          found: false,
          person,
          message: `No exchange with host LC id=${this.defaultLcId} for person ${personId}`,
        };
      }

      const exchanges: ExchangeSummary[] = filtered.map((app: any) => ({
        application_id: app.id,
        id: app.id,
        created_at: app.created_at,
        current_status: app.current_status,
        status: app.status,
        experience_start_date: app.experience_start_date,
        experience_end_date: app.experience_end_date,
        date_matched: app.date_matched,
        date_approved: app.date_approved,
        date_realized: app.date_realized,
        matched_or_rejected_at: app.matched_or_rejected_at,
        host_lc: app.host_lc
          ? { id: app.host_lc.id, name: app.host_lc.name }
          : null,
        host_lc_name: app.host_lc_name ?? null,
        meta: app.meta ?? null,
        opportunity: app.opportunity
          ? {
              id: app.opportunity.id,
              title: app.opportunity.title,
              organisation: app.opportunity.organisation
                ? {
                    id: app.opportunity.organisation.id,
                    name: app.opportunity.organisation.name,
                  }
                : null,
            }
          : null,
        slot: app.slot ?? null,
        person: app.person
          ? {
              id: app.person.id,
              first_name: app.person.first_name,
              last_name: app.person.last_name,
              full_name: app.person.full_name,
            }
          : null,
      }));

      const personObj =
        (filtered[0] && filtered[0].person) ||
        (apps[0] && apps[0].person) ||
        null;

      const personSummary: PersonSummary | undefined = personObj
        ? {
            id: personObj.id,
            first_name: personObj.first_name,
            last_name: personObj.last_name,
            full_name: personObj.full_name,
          }
        : { id: personId };

      return {
        found: true,
        person: personSummary,
        exchanges,
      };
    } catch (err: any) {
      if (err?.response && err?.status) throw err;
      const details = err?.response?.data ?? err?.message ?? err;
      throw new InternalServerErrorException({
        message: 'Error calling EXPA GraphQL',
        details,
      });
    }
  }
}
