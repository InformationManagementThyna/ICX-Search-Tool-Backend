// src/app.module.ts
import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';

import { PersonsModule } from './persons/persons.module';
import { AuthenticationModule } from './authentication/authentication.module';
import { OpportunitiesModule } from './opportunities/opportunities.module';
import { CurrencyModule } from './currency/currency.module';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { EpSearchModule } from './ep-search/ep-search.module';
import { CostLifeModule } from './cost-life/cost-life.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    // Make cache module available globally to all modules
    CacheModule.register({
      isGlobal: true,
      ttl: Number(process.env.CACHE_TTL_SECONDS) || 60, // seconds
      max: 1000,
    }),

    MongooseModule.forRoot(
      process.env.MONGO_URI || 'mongodb://localhost:27017/SearchTool',
    ),

    PersonsModule,
    AuthenticationModule,
    OpportunitiesModule,
    CurrencyModule,
    EpSearchModule, // <-- add this
    CostLifeModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
