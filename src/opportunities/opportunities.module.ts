import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OpportunitiesController } from './opportunities.controller';
import { HttpModule } from '@nestjs/axios';
import { ExpaService } from './expa.service';
import { OpportunitiesService } from './opportunities.service';
import { Opportunity, OpportunitySchema } from './schemas/opportunity.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Opportunity.name, schema: OpportunitySchema },
    ]),
    HttpModule,
  ],
  controllers: [OpportunitiesController],
  providers: [OpportunitiesService, ExpaService],
  exports: [OpportunitiesService],
})
export class OpportunitiesModule {}
