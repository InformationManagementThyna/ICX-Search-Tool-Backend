import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Opportunity,
  OpportunityDocument,
} from '../opportunities/schemas/opportunity.schema';
import { ExpaService } from '../opportunities/expa.service';

@Injectable()
export class OpportunitiesService {
  private readonly logger = new Logger(OpportunitiesService.name);

  constructor(
    @InjectModel(Opportunity.name)
    private readonly opportunityModel: Model<OpportunityDocument>,
    private readonly expaService: ExpaService,
  ) {}

  async list(filter: any = {}, page = 1, limit = 20) {
    const q: any = {};
    if (filter.title) q.title = { $regex: filter.title, $options: 'i' };
    if (filter.programme) q.programme = filter.programme;
    if (filter.city_name)
      q.city_name = { $regex: filter.city_name, $options: 'i' };
    if (filter.is_remote !== undefined)
      q.is_remote = filter.is_remote === 'true' || filter.is_remote === true;
    if (filter.min_slots)
      q.available_slots = { $gte: Number(filter.min_slots) };
    if (filter.max_slots) {
      q.available_slots = q.available_slots || {};
      q.available_slots.$lte = Number(filter.max_slots);
    }

    const skip = (page - 1) * limit;
    const items = await this.opportunityModel
      .find(q)
      .skip(skip)
      .limit(limit)
      .exec();
    const total = await this.opportunityModel.countDocuments(q).exec();
    return { items, total, page, limit };
  }

  async findById(id: string) {
    return this.opportunityModel.findById(id).exec();
  }

  /**
   * Sync opportunities from EXPA into local Mongo.
   * Keeps signature (lcId, adminToken) for compatibility with the controller.
   */
  async syncFromExpa(lcId: number, adminToken?: string) {
    // fetch raw nodes from EXPA (token optional; falls back to env inside service)
    const nodes = await this.expaService.fetchOpportunitiesForLC(
      lcId,
      adminToken,
    );

    const ops = nodes.map(async (n: any) => {
      // programme normalization (we requested programme { short_name short_name_display })
      const programmeNormalized: string | undefined =
        typeof n.programme === 'string'
          ? n.programme
          : n.programme?.short_name
            ? String(n.programme.short_name)
            : undefined;

      // normalize remote_opportunity → boolean is_remote
      let isRemote = false;
      if (typeof n.remote_opportunity === 'boolean') {
        isRemote = n.remote_opportunity;
      } else if (
        n.remote_opportunity !== undefined &&
        n.remote_opportunity !== null
      ) {
        const v = String(n.remote_opportunity).toLowerCase();
        isRemote = v === 'true' || v === 'yes' || v === '1';
      }

      // normalize available slots: prefer available_openings scalar, fall back to array length
      let availableSlots: number | undefined = undefined;
      if (typeof n.available_openings === 'number') {
        availableSlots = n.available_openings;
      } else if (
        n.available_openings !== undefined &&
        n.available_openings !== null &&
        !isNaN(Number(n.available_openings))
      ) {
        availableSlots = Number(n.available_openings);
      } else if (Array.isArray(n.available_slots)) {
        availableSlots = n.available_slots.length;
      }

      const applicationsCount: number | undefined =
        n.applicants_count ?? n.applications_count ?? undefined;

      const doc: Partial<Opportunity> = {
        expaId: n.id,
        title: n.title,
        description: n.description,
        programme: programmeNormalized,
        status: n.status ?? undefined,
        is_remote: isRemote,
        earliest_start_date: n.earliest_start_date
          ? new Date(n.earliest_start_date)
          : undefined,
        latest_end_date: n.latest_end_date
          ? new Date(n.latest_end_date)
          : undefined,
        available_slots: availableSlots,
        applications_count: applicationsCount,
        city_name: n.role_info?.city ?? n.city?.name ?? undefined,
        branch_id:
          n.branch?.id !== undefined && n.branch?.id !== null
            ? Number(n.branch.id)
            : undefined,

        // Altair fields mapped
        external_opportunity_link: n.external_opportunity_link ?? undefined,
        current_status: n.current_status ?? undefined,
        date_opened: n.date_opened ? new Date(n.date_opened) : undefined,
        branch: n.branch ?? undefined,
        home_mc: n.home_mc ?? undefined,
        home_lc: n.home_lc ?? undefined,
        host_lc: n.host_lc ?? undefined,
        programme_obj: n.programme ?? undefined,
        programme_fees: n.programme_fees ?? undefined,
        project_name: n.project_name ?? undefined,
        available_openings:
          typeof n.available_openings === 'number'
            ? n.available_openings
            : n.available_openings
              ? Number(n.available_openings)
              : undefined,
        applicants_count_alt:
          typeof n.applicants_count === 'number'
            ? n.applicants_count
            : n.applicants_count
              ? Number(n.applicants_count)
              : undefined,
        openings:
          typeof n.openings === 'number'
            ? n.openings
            : n.openings
              ? Number(n.openings)
              : undefined,
        available_slots_obj: Array.isArray(n.available_slots)
          ? n.available_slots
          : [],
        duration: n.duration ?? undefined,
        opportunity_duration_type: n.opportunity_duration_type ?? undefined,
        logistics_info: n.logistics_info ?? undefined,
        legal_info: n.legal_info ?? undefined,
        role_info: n.role_info ?? undefined,
        specifics_info: n.specifics_info ?? undefined,
        remote_opportunity: n.remote_opportunity ?? undefined,

        raw: n,
      } as Partial<Opportunity>;

      return this.opportunityModel
        .findOneAndUpdate({ expaId: n.id }, doc, {
          upsert: true,
          new: true,
        })
        .exec();
    });

    const results = await Promise.all(ops);
    this.logger.log(`Synced ${results.length} opportunities into local DB`);
    return results;
  }

  async updateLocal(id: string, payload: any) {
    return this.opportunityModel
      .findByIdAndUpdate(id, payload, { new: true })
      .exec();
  }

  async deleteLocal(id: string) {
    return this.opportunityModel.findByIdAndDelete(id).exec();
  }
}
