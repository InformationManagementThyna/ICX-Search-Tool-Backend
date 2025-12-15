import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CostLifeService } from './cost-life.service';
import { CostLifeController } from './cost-life.controller';
import { Item, ItemSchema } from './schemas/item.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Item.name, schema: ItemSchema }]),
  ],
  providers: [CostLifeService],
  controllers: [CostLifeController],
})
export class CostLifeModule {}
