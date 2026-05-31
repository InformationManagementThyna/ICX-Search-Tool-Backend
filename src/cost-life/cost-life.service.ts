// src/cost-life/cost-life.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { Item, ItemDocument } from './schemas/item.schema';
import { CreateItemInput, UpdateItemInput } from './dto/item.types';

@Injectable()
export class CostLifeService {
  constructor(
    @InjectModel(Item.name) private readonly itemModel: Model<ItemDocument>,
  ) {}

  async create(input: CreateItemInput) {
    const created = new this.itemModel(input);
    return created.save();
  }

  async findAll() {
    return this.itemModel.find().sort({ createdAt: -1 }).exec();
  }

  async findOne(id: string) {
    if (!isValidObjectId(id)) throw new NotFoundException('Item not found');
    const item = await this.itemModel.findById(id).exec();
    if (!item) throw new NotFoundException('Item not found');
    return item;
  }

  async update(id: string, input: UpdateItemInput) {
    if (!isValidObjectId(id)) throw new NotFoundException('Item not found');
    const updated = await this.itemModel
      .findByIdAndUpdate(id, input, { new: true, runValidators: true })
      .exec();
    if (!updated) throw new NotFoundException('Item not found');
    return updated;
  }

  async remove(id: string) {
    if (!isValidObjectId(id)) throw new NotFoundException('Item not found');
    const deleted = await this.itemModel.findByIdAndDelete(id).exec();
    if (!deleted) throw new NotFoundException('Item not found');
    return { deleted: true };
  }
}
