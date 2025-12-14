import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EpSearchService } from './ep-search.service';
import { EpSearchController } from './ep-search.controller';

@Module({
  imports: [
    // Configure HttpModule using ConfigService so we can set timeout from env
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
