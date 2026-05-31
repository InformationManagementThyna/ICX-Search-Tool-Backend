// src/cost-life/cost-life.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CostLifeService } from './cost-life.service';
import { CostLifeResolver } from './cost-life.resolver';
import { Item, ItemSchema } from './schemas/item.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Item.name, schema: ItemSchema }]),
  ],
  providers: [CostLifeService, CostLifeResolver],
})
export class CostLifeModule {}
