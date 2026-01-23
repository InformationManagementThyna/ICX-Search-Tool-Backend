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

  // Keep raw payload for full fidelity
  @Prop({ type: Object, default: {} })
  raw: any;

  // --- Additional fields mapped from Altair query ---
  @Prop({ type: String, default: null })
  external_opportunity_link: string | null;

  @Prop({ type: String, default: null })
  current_status: string | null;

  @Prop({ type: Date, default: null })
  date_opened: Date | null;

  @Prop({ type: Object, default: {} })
  branch: any;

  @Prop({ type: Object, default: {} })
  home_mc: any;

  @Prop({ type: Object, default: {} })
  home_lc: any;

  @Prop({ type: Object, default: {} })
  host_lc: any;

  @Prop({ type: Object, default: {} })
  programme_obj: any;

  @Prop({ type: Object, default: {} })
  programme_fees: any;

  @Prop({ type: String, default: null })
  project_name: string | null;

  @Prop({ type: Number, default: null })
  available_openings: number | null;

  @Prop({ type: Number, default: null })
  applicants_count_alt: number | null; // keep original applicants_count too

  @Prop({ type: Number, default: null })
  openings: number | null;

  @Prop({ type: Array, default: [] })
  available_slots_obj: any[];

  @Prop({ type: Object, default: {} })
  opportunity_duration_type: any;

  @Prop({ type: Object, default: {} })
  logistics_info: any;

  @Prop({ type: Object, default: {} })
  legal_info: any;

  @Prop({ type: Object, default: {} })
  role_info: any;

  @Prop({ type: Object, default: {} })
  specifics_info: any;

  @Prop({ type: Number, default: null })
  duration: number | null;

  @Prop({ type: Boolean, default: false })
  remote_opportunity: boolean;
}

export const OpportunitySchema = SchemaFactory.createForClass(Opportunity);
