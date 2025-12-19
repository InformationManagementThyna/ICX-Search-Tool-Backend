// src/ep-search/ep-search.module.ts
import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EpSearchService } from './ep-search.service';
import { EpSearchController } from './ep-search.controller';

@Module({
  imports: [
    ConfigModule,
    HttpModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        timeout: Number(config.get('HTTP_TIMEOUT_MS', 5000)),
        maxRedirects: 5,
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [EpSearchController],
  providers: [EpSearchService],
  exports: [EpSearchService],
})
export class EpSearchModule {}
