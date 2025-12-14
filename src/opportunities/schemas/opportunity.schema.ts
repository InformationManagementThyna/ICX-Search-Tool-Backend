import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type OpportunityDocument = Opportunity & Document;

@Schema({ timestamps: true })
export class Opportunity {
  @Prop({ unique: true, index: true, required: true })
  expaId: string;

  @Prop({ type: String, default: '' })
  title: string;

  @Prop({ type: String, default: '' })
  description: string;

  @Prop({ type: String, default: null })
  programme: string;

  @Prop({ type: String, default: null })
  status: string;

  @Prop({ type: Boolean, default: false })
  is_remote: boolean;

  @Prop({ type: Date, default: null })
  earliest_start_date: Date;

  @Prop({ type: Date, default: null })
  latest_end_date: Date;

  @Prop({ type: Number, default: null })
  available_slots: number;

  @Prop({ type: Number, default: null })
  applications_count: number;

  @Prop({ type: String, default: null })
  city_name: string;

  @Prop({ type: Number, default: null })
  branch_id: number;

  @Prop({ type: Object, default: {} })
  raw: any;
}

export const OpportunitySchema = SchemaFactory.createForClass(Opportunity);
