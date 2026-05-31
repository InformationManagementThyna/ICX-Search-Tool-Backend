// src/cost-life/cost-life.resolver.ts
import { Resolver, Query, Mutation, Args, ID } from '@nestjs/graphql';
import { CostLifeService } from './cost-life.service';
import {
  ItemType,
  CreateItemInput,
  UpdateItemInput,
  DeleteItemResult,
} from './dto/item.types';

@Resolver(() => ItemType)
export class CostLifeResolver {
  constructor(private readonly costLifeService: CostLifeService) {}

  @Query(() => [ItemType], { name: 'costLifeItems' })
  async findAll(): Promise<ItemType[]> {
    const items = await this.costLifeService.findAll();
    return items.map((i) => {
      const obj = i.toObject();
      return { ...obj, _id: obj._id.toString() };
    });
  }

  @Query(() => ItemType, { name: 'costLifeItem' })
  async findOne(@Args('id', { type: () => ID }) id: string): Promise<ItemType> {
    const item = await this.costLifeService.findOne(id);
    const obj = item.toObject();
    return { ...obj, _id: obj._id.toString() };
  }

  @Mutation(() => ItemType, { name: 'createCostLifeItem' })
  async create(@Args('input') input: CreateItemInput): Promise<ItemType> {
    const item = await this.costLifeService.create(input);
    const obj = item.toObject();
    return { ...obj, _id: obj._id.toString() };
  }

  @Mutation(() => ItemType, { name: 'updateCostLifeItem' })
  async update(
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: UpdateItemInput,
  ): Promise<ItemType> {
    const item = await this.costLifeService.update(id, input);
    const obj = item.toObject();
    return { ...obj, _id: obj._id.toString() };
  }

  @Mutation(() => DeleteItemResult, { name: 'deleteCostLifeItem' })
  async remove(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<DeleteItemResult> {
    return this.costLifeService.remove(id);
  }
}
