import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ItemDocument = Item & Document;

@Schema({ collection: 'cost_life_items', timestamps: true })
export class Item {
  @Prop({ type: String, required: false })
  name?: string;

  @Prop({ type: Number, required: false })
  price?: number;

  @Prop({ type: String, required: false, default: 'USD' })
  currency?: string;

  // store URL or filename
  @Prop({ type: String, required: false })
  image?: string;
}

export const ItemSchema = SchemaFactory.createForClass(Item);
