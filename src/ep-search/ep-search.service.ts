// src/ep-search/ep-search.service.ts
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom } from 'rxjs';
import {
  EpSearchResult,
  PersonProfile,
  RealExperienceCard,
  ApprovedCard,
  AcceptedCard,
  RealizationBrokenCard,
  CancelledCard,
} from './dto/ep-search.types';

const LC_NAME = 'LC THYNA';

// Priority: higher index = better/final status wins
const STATUS_PRIORITY: Record<string, number> = {
  rejected: 0,
  withdrawn: 1,
  approval_broken: 2,
  accepted: 3,
  approved: 4,
  realization_broken: 5,
  realized: 6,
  finished: 7,
  completed: 8,
};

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

  // ─── helpers ──────────────────────────────────────────────────────────────

  private get authHeader(): string {
    return this.adminToken.startsWith('Bearer') ||
      this.adminToken.startsWith('bearer')
      ? this.adminToken
      : `${this.adminToken}`;
  }

  private async post(query: string, variables: any): Promise<any> {
    const resp$ = this.http.post(
      this.expaUrl,
      { query, variables },
      {
        headers: {
          Authorization: this.authHeader,
          'Content-Type': 'application/json',
        },
      },
    );
    const resp = await lastValueFrom(resp$);
    return resp.data;
  }

  private getStatus(app: any): string {
    return (app?.status ?? app?.current_status ?? '').toLowerCase().trim();
  }

  private getProgramme(app: any): string | undefined {
    const p = app?.opportunity?.programme;
    if (!p) return undefined;
    return p.short_name_display ?? p.short_name ?? undefined;
  }

  private getHostLc(app: any): string | undefined {
    return app?.opportunity?.host_lc?.name ?? app?.host_lc?.name ?? undefined;
  }

  // ─── deduplicate: one app per opportunity (keep highest status) ───────────

  private deduplicateByOpportunity(apps: any[]): any[] {
    const map = new Map<string, any>();

    for (const app of apps) {
      const oppId = String(app?.opportunity?.id ?? app?.id ?? 'unknown');
      const status = this.getStatus(app);
      const priority = STATUS_PRIORITY[status] ?? -1;

      if (!map.has(oppId)) {
        map.set(oppId, app);
      } else {
        const existing = map.get(oppId)!;
        const existingPriority =
          STATUS_PRIORITY[this.getStatus(existing)] ?? -1;
        if (priority > existingPriority) {
          map.set(oppId, app);
        }
      }
    }

    return Array.from(map.values());
  }

  // ─── card messages ────────────────────────────────────────────────────────

  private msgRealized(title: string): string {
    return `Is currently doing the experience "${title}" with ${LC_NAME}.`;
  }
  private msgFinished(title: string): string {
    return `Has finished the experience "${title}" with ${LC_NAME} and returned home.`;
  }
  private msgCompleted(title: string): string {
    return `Has fully completed "${title}" with ${LC_NAME} including the closing process.`;
  }
  private msgApproved(title: string): string {
    return `Has been approved for "${title}" but has not yet started the experience.`;
  }
  private msgAccepted(title: string): string {
    return `Has been accepted for "${title}" but is not yet approved.`;
  }
  private msgRealizationBroken(title: string): string {
    return `Started the experience "${title}" but broke the realization before completing it.`;
  }
  private msgApprovalBroken(title: string): string {
    return `Was approved for "${title}" but the approval was broken before the experience started.`;
  }
  private msgWithdrawn(title: string): string {
    return `Withdrew from the application for "${title}".`;
  }
  private msgRejected(title: string): string {
    return `Was rejected from "${title}" with ${LC_NAME}.`;
  }

  // ─── card mappers ─────────────────────────────────────────────────────────

  private mapReal(
    app: any,
    type: 'realized' | 'finished' | 'completed',
  ): RealExperienceCard {
    const title = app.opportunity?.title ?? 'Unknown Opportunity';
    const msgFn =
      type === 'realized'
        ? this.msgRealized.bind(this)
        : type === 'finished'
          ? this.msgFinished.bind(this)
          : this.msgCompleted.bind(this);

    return {
      application_id: app.id,
      status: app.status ?? app.current_status,
      opportunity_title: title,
      organisation: app.opportunity?.organisation?.name ?? undefined,
      experience_start_date: app.experience_start_date ?? undefined,
      experience_end_date: app.experience_end_date ?? undefined,
      date_realized: app.date_realized ?? app.meta?.date_realized ?? undefined,
      date_approved: app.date_approved ?? app.meta?.date_approved ?? undefined,
      slot_start_date: app.slot?.start_date ?? undefined,
      slot_end_date: app.slot?.end_date ?? undefined,
      programme: this.getProgramme(app),
      host_lc: this.getHostLc(app),
      message: msgFn(title),
    };
  }

  private mapApproved(app: any): ApprovedCard {
    const title = app.opportunity?.title ?? 'Unknown Opportunity';
    return {
      application_id: app.id,
      status: app.status ?? app.current_status,
      opportunity_title: title,
      date_approved: app.date_approved ?? app.meta?.date_approved ?? undefined,
      slot_start_date: app.slot?.start_date ?? undefined,
      slot_end_date: app.slot?.end_date ?? undefined,
      programme: this.getProgramme(app),
      message: this.msgApproved(title),
    };
  }

  private mapAccepted(app: any): AcceptedCard {
    const title = app.opportunity?.title ?? 'Unknown Opportunity';
    return {
      application_id: app.id,
      status: app.status ?? app.current_status,
      opportunity_title: title,
      date_matched: app.date_matched ?? app.meta?.date_matched ?? undefined,
      programme: this.getProgramme(app),
      message: this.msgAccepted(title),
    };
  }

  private mapRealizationBroken(app: any): RealizationBrokenCard {
    const title = app.opportunity?.title ?? 'Unknown Opportunity';
    return {
      application_id: app.id,
      status: app.status ?? app.current_status,
      opportunity_title: title,
      date_realized: app.date_realized ?? app.meta?.date_realized ?? undefined,
      experience_start_date: app.experience_start_date ?? undefined,
      experience_end_date: app.experience_end_date ?? undefined,
      programme: this.getProgramme(app),
      message: this.msgRealizationBroken(title),
    };
  }

  private mapCancelled(
    app: any,
    type: 'approval_broken' | 'withdrawn' | 'rejected',
  ): CancelledCard {
    const title = app.opportunity?.title ?? 'Unknown Opportunity';
    const msgFn =
      type === 'approval_broken'
        ? this.msgApprovalBroken.bind(this)
        : type === 'withdrawn'
          ? this.msgWithdrawn.bind(this)
          : this.msgRejected.bind(this);
    return {
      application_id: app.id,
      status: app.status ?? app.current_status,
      opportunity_title: title,
      programme: this.getProgramme(app),
      message: msgFn(title),
    };
  }

  // ─── fetch applications ───────────────────────────────────────────────────

  private async fetchApplications(personId: number | string): Promise<any[]> {
    const query = `
      query AllOpportunityApplication($person_id: Int!, $per_page: Int!) {
        allOpportunityApplication(
          filters: { person_id: $person_id }
          pagination: { per_page: $per_page }
        ) {
          data {
            id
            status
            current_status
            experience_start_date
            experience_end_date
            date_matched
            date_approved
            date_realized
            matched_or_rejected_at

            host_lc { id name }

            meta {
              date_matched
              date_approved
              date_realized
            }

            opportunity {
              id
              title
              organisation { id name }
              host_lc { id name }
              programme { id short_name short_name_display }
            }

            slot { id title start_date end_date }

            person {
              id
              full_name
              first_name
              last_name
              dob
              home_lc { name }
              home_mc { name }
              person_profile {
                nationalities { name }
                skills { constant_name }
                backgrounds { name }
                languages { constant_name }
              }
            }
          }
          paging { total_items total_pages current_page }
        }
      }
    `;

    const body = await this.post(query, {
      person_id: Number(personId),
      per_page: 500,
    });

    if (body?.errors && !body?.data?.allOpportunityApplication) {
      throw new InternalServerErrorException({
        message: 'EXPA GraphQL returned errors',
        details: body.errors,
      });
    }

    return body?.data?.allOpportunityApplication?.data ?? [];
  }

  // ─── build person profile ─────────────────────────────────────────────────

  private buildPersonProfile(
    raw: any,
    personId: number | string,
  ): PersonProfile {
    if (!raw) return { id: personId };
    return {
      id: raw.id,
      full_name: raw.full_name ?? undefined,
      first_name: raw.first_name ?? undefined,
      last_name: raw.last_name ?? undefined,
      date_of_birth: raw.dob ?? undefined,
      home_lc: raw.home_lc?.name ?? undefined,
      home_mc: raw.home_mc?.name ?? undefined,
      nationalities: (raw.person_profile?.nationalities ?? [])
        .map((n: any) => n?.name)
        .filter(Boolean),
      skills: (raw.person_profile?.skills ?? [])
        .map((s: any) => s?.constant_name)
        .filter(Boolean),
      backgrounds: (raw.person_profile?.backgrounds ?? [])
        .map((b: any) => b?.name)
        .filter(Boolean),
      languages: (raw.person_profile?.languages ?? [])
        .map((l: any) => l?.constant_name)
        .filter(Boolean),
    };
  }

  // ─── main ─────────────────────────────────────────────────────────────────

  async findPersonExchanges(
    personId: number | string,
  ): Promise<EpSearchResult> {
    try {
      const apps = await this.fetchApplications(personId);

      // ── no apps at all ─────────────────────────────────────────────────
      if (!apps.length) {
        return {
          found: false,
          person: { id: personId },
          message: `No applications found on EXPA for person ID ${personId}.`,
        };
      }

      // ── build person from first app ────────────────────────────────────
      const person = this.buildPersonProfile(apps[0]?.person ?? null, personId);

      // ── filter only LC THYNA apps ──────────────────────────────────────
      const lcApps = apps.filter((app: any) => {
        const host = app?.host_lc ?? app?.opportunity?.host_lc;
        if (!host || host.id == null) return false;
        return Number(host.id) === Number(this.defaultLcId);
      });

      // ── no LC THYNA apps ───────────────────────────────────────────────
      if (!lcApps.length) {
        return {
          found: false,
          person,
          message: `No applications with ${LC_NAME} found for this person.`,
          summary: {
            total_applications: 0,
            has_real_experience: false,
            real_experience_count: 0,
          },
        };
      }

      // ── deduplicate: one card per opportunity (keep highest status) ────
      const deduplicated = this.deduplicateByOpportunity(lcApps);

      // ── group by final status ──────────────────────────────────────────
      const realized: RealExperienceCard[] = [];
      const finished: RealExperienceCard[] = [];
      const completed: RealExperienceCard[] = [];
      const approved: ApprovedCard[] = [];
      const accepted: AcceptedCard[] = [];
      const realization_broken: RealizationBrokenCard[] = [];
      const approval_broken: CancelledCard[] = [];
      const withdrawn: CancelledCard[] = [];
      const rejected: CancelledCard[] = [];

      for (const app of deduplicated) {
        const status = this.getStatus(app);
        switch (status) {
          case 'realized':
            realized.push(this.mapReal(app, 'realized'));
            break;
          case 'finished':
            finished.push(this.mapReal(app, 'finished'));
            break;
          case 'completed':
            completed.push(this.mapReal(app, 'completed'));
            break;
          case 'approved':
            approved.push(this.mapApproved(app));
            break;
          case 'accepted':
            accepted.push(this.mapAccepted(app));
            break;
          case 'realization_broken':
            realization_broken.push(this.mapRealizationBroken(app));
            break;
          case 'approval_broken':
            approval_broken.push(this.mapCancelled(app, 'approval_broken'));
            break;
          case 'withdrawn':
            withdrawn.push(this.mapCancelled(app, 'withdrawn'));
            break;
          case 'rejected':
            rejected.push(this.mapCancelled(app, 'rejected'));
            break;
          default:
            rejected.push({
              ...this.mapCancelled(app, 'rejected'),
              status: app.status ?? app.current_status ?? status,
              message: `Application status: "${status}" — no experience completed with ${LC_NAME}.`,
            });
        }
      }

      const realCount = realized.length + finished.length + completed.length;

      const topMessage =
        realCount > 0
          ? `Has ${realCount} real experience${realCount > 1 ? 's' : ''} with ${LC_NAME}.`
          : `Has no completed experiences with ${LC_NAME}.`;

      return {
        found: true,
        person,
        message: topMessage,
        summary: {
          total_applications: deduplicated.length,
          has_real_experience: realCount > 0,
          real_experience_count: realCount,
        },
        realized: realized.length ? realized : undefined,
        finished: finished.length ? finished : undefined,
        completed: completed.length ? completed : undefined,
        approved: approved.length ? approved : undefined,
        accepted: accepted.length ? accepted : undefined,
        realization_broken: realization_broken.length
          ? realization_broken
          : undefined,
        approval_broken: approval_broken.length ? approval_broken : undefined,
        withdrawn: withdrawn.length ? withdrawn : undefined,
        rejected: rejected.length ? rejected : undefined,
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
