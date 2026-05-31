// src/opportunities/opportunities.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Opportunity, OpportunityDocument } from './schemas/opportunity.schema';
import { ExpaService } from './expa.service';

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

  async syncFromExpa(lcId: number, adminToken?: string) {
    const nodes = await this.expaService.fetchOpportunitiesForLC(
      lcId,
      adminToken,
    );

    const ops = nodes.map(async (n: any) => {
      const programmeNormalized: string | undefined =
        typeof n.programme === 'string'
          ? n.programme
          : n.programme?.short_name
            ? String(n.programme.short_name)
            : undefined;

      let isRemote = false;
      if (typeof n.remote_opportunity === 'boolean') {
        isRemote = n.remote_opportunity;
      } else if (n.remote_opportunity != null) {
        const v = String(n.remote_opportunity).toLowerCase();
        isRemote = v === 'true' || v === 'yes' || v === '1';
      }

      let availableSlots: number | undefined = undefined;
      if (typeof n.available_openings === 'number') {
        availableSlots = n.available_openings;
      } else if (
        n.available_openings != null &&
        !isNaN(Number(n.available_openings))
      ) {
        availableSlots = Number(n.available_openings);
      } else if (Array.isArray(n.available_slots)) {
        availableSlots = n.available_slots.length;
      }

      const doc: Partial<Opportunity> = {
        expaId: n.id,
        title: n.title,
        status: n.status ?? undefined,
        current_status: n.current_status ?? undefined,
        experience_type: n.experience_type ?? undefined,
        is_remote: isRemote,
        remote_opportunity: isRemote,
        earliest_start_date: n.earliest_start_date
          ? new Date(n.earliest_start_date)
          : undefined,
        latest_end_date: n.latest_end_date
          ? new Date(n.latest_end_date)
          : undefined,
        applications_close_date: n.applications_close_date
          ? new Date(n.applications_close_date)
          : undefined,
        date_opened: n.date_opened ? new Date(n.date_opened) : undefined,
        duration: n.duration ?? undefined,
        openings:
          typeof n.openings === 'number'
            ? n.openings
            : n.openings
              ? Number(n.openings)
              : undefined,
        applicants_count:
          typeof n.applicants_count === 'number'
            ? n.applicants_count
            : undefined,
        available_slots: availableSlots,
        available_openings:
          typeof n.available_openings === 'number'
            ? n.available_openings
            : undefined,
        city_name: n.role_info?.city ?? undefined,
        branch_id: n.branch?.id != null ? Number(n.branch.id) : undefined,
        project_name: n.project_name ?? undefined,
        external_opportunity_link: n.external_opportunity_link ?? undefined,
        programme: programmeNormalized,

        // Rich objects
        branch: n.branch ?? undefined,
        managers: n.managers ?? [],
        programmes: n.programmes ?? [],
        backgrounds: n.backgrounds ?? [],
        languages: n.languages ?? [],
        tag_lists: n.tag_lists ?? [],
        sdg_info: n.sdg_info ?? undefined,
        opportunity_duration_type: n.opportunity_duration_type ?? undefined,
        home_mc: n.home_mc ?? undefined,
        home_lc: n.home_lc ?? undefined,
        host_lc: n.host_lc ?? undefined,
        programme_obj: n.programme ?? undefined,
        programme_fees: n.programme_fees ?? undefined,
        available_slots_obj: Array.isArray(n.available_slots)
          ? n.available_slots
          : [],
        logistics_info: n.logistics_info ?? undefined,
        legal_info: n.legal_info ?? undefined,
        role_info: n.role_info ?? undefined,
        specifics_info: n.specifics_info ?? undefined,
        raw: n,
      } as Partial<Opportunity>;

      return this.opportunityModel
        .findOneAndUpdate({ expaId: n.id }, doc, { upsert: true, new: true })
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
