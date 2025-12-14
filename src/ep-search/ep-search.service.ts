import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom } from 'rxjs';
import { EpSearchResult } from './dto/ep-search.dto';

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
    // assert non-null (throws at runtime if missing). You can also handle differently.
    this.adminToken = this.config.get<string>('ADMIN_TOKEN')!;
    this.defaultLcId = Number(this.config.get<number | string>('LC_ID', 1277));

    if (!this.expaUrl)
      throw new Error('EXPA_ENDPOINT is not set in environment');
    if (!this.adminToken)
      throw new Error('ADMIN_TOKEN is not set in environment');
  }

  async findPersonExchanges(
    personId: number | string,
    hostLcId?: number,
  ): Promise<EpSearchResult> {
    const hostId = hostLcId ?? this.defaultLcId;

    const query = `
      query PersonWithApplications($id: ID!, $first: Int!) {
        person(id: $id) {
          id
          first_name
          last_name
          email
          opportunity_applications(first: $first) {
            nodes {
              id
              status
              experience_start_date
              experience_end_date
              opportunity {
                id
                programme {
                  id
                  short_name
                }
                title
                host_lc {
                  id
                  name
                }
              }
            }
          }
        }
      }
    `;

    // GraphQL ID type — pass as string
    const variables = { id: String(personId), first: 100 };

    try {
      // Authorization header behavior kept exactly as you requested:
      // - if ADMIN_TOKEN already contains 'Bearer' use as-is
      // - otherwise use the token value as-is (keeps your current leading-space usage)
      const authHeader =
        this.adminToken.startsWith('Bearer') ||
        this.adminToken.startsWith('bearer')
          ? this.adminToken
          : ` ${this.adminToken}`;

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

      if (body?.errors && body.errors.length) {
        throw new InternalServerErrorException({
          message: 'GraphQL returned errors',
          details: body.errors,
        });
      }

      const person = body?.data?.person;
      if (!person) {
        throw new NotFoundException({
          found: false,
          message: `Person with id ${personId} not found`,
        });
      }

      const apps = person.opportunity_applications?.nodes ?? [];

      const filtered = apps.filter((app: any) => {
        const host = app?.opportunity?.host_lc;
        if (!host || host.id == null) return false;
        return Number(host.id) === Number(hostId);
      });

      if (!filtered.length) {
        return {
          found: false,
          person: {
            id: person.id,
            first_name: person.first_name,
            last_name: person.last_name,
            email: person.email,
          },
          message: `No exchange with host LC id=${hostId} for person ${personId}`,
        };
      }

      const exchanges = filtered.map((app: any) => ({
        application_id: app.id,
        status: app.status,
        start_date: app.experience_start_date,
        end_date: app.experience_end_date,
        opportunity: {
          id: app.opportunity?.id,
          // programme is an object: { id, short_name }
          programme: app.opportunity?.programme,
          title: app.opportunity?.title,
          host_lc: {
            id: app.opportunity?.host_lc?.id,
            name: app.opportunity?.host_lc?.name,
          },
        },
      }));

      return {
        found: true,
        person: {
          id: person.id,
          first_name: person.first_name,
          last_name: person.last_name,
          email: person.email,
        },
        exchanges,
      };
    } catch (err: any) {
      // rethrow Nest HTTP exceptions unchanged
      if (err?.status && err?.response) throw err;
      const details = err?.response?.data ?? err?.message ?? err;
      throw new InternalServerErrorException({
        message: 'Error calling EXPA GraphQL',
        details,
      });
    }
  }
}
