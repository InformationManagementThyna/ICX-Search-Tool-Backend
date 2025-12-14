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
      // programme normalization (we requested programme { id })
      const programmeNormalized: string | undefined =
        typeof n.programme === 'string'
          ? n.programme
          : n.programme?.id
            ? String(n.programme.id)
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
        city_name: n.city?.name ?? undefined,
        branch_id:
          n.branch?.id !== undefined && n.branch?.id !== null
            ? Number(n.branch.id)
            : undefined,
        raw: n,
      };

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
