// src/opportunities/opportunities.resolver.ts
import {
  Resolver,
  Query,
  Mutation,
  Args,
  ID,
  Int,
  Context,
} from '@nestjs/graphql';
import { ForbiddenException, BadRequestException } from '@nestjs/common';
import { OpportunitiesService } from './opportunities.service';
import { ExpaService } from './expa.service';
import {
  OpportunityType,
  OpportunitiesListResult,
  OpportunityFilterInput,
  UpdateOpportunityInput,
  SyncResult,
  DeleteOpportunityResult,
} from './dto/opportunity.types';

@Resolver(() => OpportunityType)
export class OpportunitiesResolver {
  constructor(
    private readonly service: OpportunitiesService,
    private readonly expaService: ExpaService,
  ) {}

  private extractToken(context: any): string {
    const auth = context?.req?.headers?.authorization || '';
    return auth.replace(/Bearer\s*/gi, '').trim();
  }

  private mapOpportunity(obj: any): OpportunityType {
    return {
      ...obj,
      _id: obj._id.toString(),
      current_status: obj.current_status ?? undefined,
      date_opened: obj.date_opened
        ? new Date(obj.date_opened).toISOString()
        : undefined,
      earliest_start_date: obj.earliest_start_date
        ? new Date(obj.earliest_start_date).toISOString()
        : undefined,
      latest_end_date: obj.latest_end_date
        ? new Date(obj.latest_end_date).toISOString()
        : undefined,
      createdAt: obj.createdAt
        ? new Date(obj.createdAt).toISOString()
        : undefined,
      updatedAt: obj.updatedAt
        ? new Date(obj.updatedAt).toISOString()
        : undefined,
    };
  }

  @Query(() => OpportunitiesListResult, { name: 'opportunities' })
  async list(
    @Args('filter', { nullable: true }) filter?: OpportunityFilterInput,
  ): Promise<OpportunitiesListResult> {
    const page = filter?.page || 1;
    const limit = filter?.limit || 20;
    const result = await this.service.list(filter || {}, page, limit);
    return {
      items: result.items.map((i) => this.mapOpportunity(i.toObject())),
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }

  @Query(() => OpportunityType, { name: 'opportunity' })
  async getOne(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<OpportunityType> {
    const res = await this.service.findById(id);
    if (!res) throw new BadRequestException('Not found');
    return this.mapOpportunity(res.toObject());
  }

  @Mutation(() => SyncResult, { name: 'syncOpportunities' })
  async sync(
    @Context() context: any,
    @Args('lcId', { type: () => Int, nullable: true }) lcId?: number,
  ): Promise<SyncResult> {
    const token = this.extractToken(context);
    if (token !== process.env.ADMIN_TOKEN) {
      throw new ForbiddenException('Invalid admin token');
    }

    const resolvedLcId = lcId || Number(process.env.LC_ID);
    if (!resolvedLcId || isNaN(resolvedLcId)) {
      throw new BadRequestException('Invalid lcId');
    }

    const results = await this.service.syncFromExpa(resolvedLcId, token);
    return { count: results.length, message: 'Synced into local DB' };
  }

  @Mutation(() => OpportunityType, { name: 'updateOpportunity' })
  async update(
    @Context() context: any,
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: UpdateOpportunityInput,
  ): Promise<OpportunityType> {
    const token = this.extractToken(context);
    if (token !== process.env.ADMIN_TOKEN) {
      throw new ForbiddenException('Invalid admin token');
    }

    const res = await this.service.updateLocal(id, input);
    if (!res) throw new BadRequestException('Not found');
    return this.mapOpportunity(res.toObject());
  }

  @Mutation(() => DeleteOpportunityResult, { name: 'deleteOpportunity' })
  async delete(
    @Context() context: any,
    @Args('id', { type: () => ID }) id: string,
  ): Promise<DeleteOpportunityResult> {
    const token = this.extractToken(context);
    if (token !== process.env.ADMIN_TOKEN) {
      throw new ForbiddenException('Invalid admin token');
    }

    const deleted = await this.service.deleteLocal(id);
    return { deleted: !!deleted };
  }
}
