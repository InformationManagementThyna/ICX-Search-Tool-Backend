// src/opportunities/dto/opportunity.types.ts
import { ObjectType, Field, ID, Int, InputType } from '@nestjs/graphql';

@ObjectType()
export class OpportunityType {
  @Field(() => ID)
  _id!: string;

  @Field({ nullable: true })
  expaId?: string;

  @Field({ nullable: true })
  title?: string;

  @Field({ nullable: true })
  description?: string;

  @Field({ nullable: true })
  programme?: string;

  @Field({ nullable: true })
  status?: string;

  @Field({ nullable: true })
  current_status?: string;

  @Field({ nullable: true })
  is_remote?: boolean;

  @Field({ nullable: true })
  remote_opportunity?: boolean;

  @Field({ nullable: true })
  earliest_start_date?: string;

  @Field({ nullable: true })
  latest_end_date?: string;

  @Field({ nullable: true })
  date_opened?: string;

  @Field(() => Int, { nullable: true })
  available_slots?: number;

  @Field(() => Int, { nullable: true })
  available_openings?: number;

  @Field(() => Int, { nullable: true })
  applications_count?: number;

  @Field(() => Int, { nullable: true })
  applicants_count_alt?: number;

  @Field(() => Int, { nullable: true })
  openings?: number;

  @Field(() => Int, { nullable: true })
  duration?: number;

  @Field(() => Int, { nullable: true })
  branch_id?: number;

  @Field({ nullable: true })
  city_name?: string;

  @Field({ nullable: true })
  project_name?: string;

  @Field({ nullable: true })
  external_opportunity_link?: string;

  @Field({ nullable: true })
  createdAt?: string;

  @Field({ nullable: true })
  updatedAt?: string;
}

@ObjectType()
export class OpportunitiesListResult {
  @Field(() => [OpportunityType])
  items!: OpportunityType[];

  @Field(() => Int)
  total!: number;

  @Field(() => Int)
  page!: number;

  @Field(() => Int)
  limit!: number;
}

@ObjectType()
export class SyncResult {
  @Field(() => Int)
  count!: number;

  @Field()
  message!: string;
}

@InputType()
export class OpportunityFilterInput {
  @Field({ nullable: true })
  title?: string;

  @Field({ nullable: true })
  programme?: string;

  @Field({ nullable: true })
  city_name?: string;

  @Field({ nullable: true })
  is_remote?: boolean;

  @Field(() => Int, { nullable: true })
  min_slots?: number;

  @Field(() => Int, { nullable: true })
  max_slots?: number;

  @Field(() => Int, { nullable: true })
  page?: number;

  @Field(() => Int, { nullable: true })
  limit?: number;
}

@InputType()
export class UpdateOpportunityInput {
  @Field({ nullable: true })
  title?: string;

  @Field({ nullable: true })
  description?: string;

  @Field({ nullable: true })
  programme?: string;

  @Field({ nullable: true })
  status?: string;

  @Field({ nullable: true })
  is_remote?: boolean;

  @Field({ nullable: true })
  earliest_start_date?: string;

  @Field({ nullable: true })
  latest_end_date?: string;

  @Field(() => Int, { nullable: true })
  available_slots?: number;

  @Field(() => Int, { nullable: true })
  applications_count?: number;

  @Field({ nullable: true })
  city_name?: string;
}

@ObjectType()
export class DeleteOpportunityResult {
  @Field({ nullable: true })
  deleted?: boolean;
}
