// src/opportunities/opportunities.scheduler.ts
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { OpportunitiesService } from './opportunities.service';

@Injectable()
export class OpportunitiesScheduler {
  private readonly logger = new Logger(OpportunitiesScheduler.name);

  constructor(private readonly opportunitiesService: OpportunitiesService) {}

  @Cron(CronExpression.EVERY_HOUR)
  async syncOpportunities() {
    const lcId = Number(process.env.LC_ID || 1277);
    const adminToken = process.env.ADMIN_TOKEN || '';

    this.logger.log(`⏰ Cron triggered — syncing opportunities for LC ${lcId}`);

    try {
      const results = await this.opportunitiesService.syncFromExpa(
        lcId,
        adminToken,
      );
      this.logger.log(
        `✅ Cron sync done — ${results.length} opportunities updated`,
      );
    } catch (err: any) {
      this.logger.error(`❌ Cron sync failed: ${err?.message || err}`);
    }
  }
}
