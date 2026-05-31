// src/opportunities/opportunities.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HttpModule } from '@nestjs/axios';
import { ExpaService } from './expa.service';
import { OpportunitiesService } from './opportunities.service';
import { OpportunitiesResolver } from './opportunities.resolver';
import { OpportunitiesScheduler } from './opportunities.scheduler';
import { Opportunity, OpportunitySchema } from './schemas/opportunity.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Opportunity.name, schema: OpportunitySchema },
    ]),
    HttpModule,
  ],
  providers: [
    OpportunitiesService,
    ExpaService,
    OpportunitiesResolver,
    OpportunitiesScheduler,
  ],
  exports: [OpportunitiesService],
})
export class OpportunitiesModule {}
