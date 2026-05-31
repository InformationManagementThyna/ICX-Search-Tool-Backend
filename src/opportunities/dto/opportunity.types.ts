// src/opportunities/dto/opportunity.types.ts
import { ObjectType, Field, ID, Int, InputType } from '@nestjs/graphql';

@ObjectType()
export class ManagerType {
  @Field({ nullable: true })
  id?: string;

  @Field({ nullable: true })
  full_name?: string;

  @Field({ nullable: true })
  email?: string;

  @Field({ nullable: true })
  aiesec_email?: string;

  @Field({ nullable: true })
  profile_photo?: string;
}

@ObjectType()
export class ProgrammeType {
  @Field({ nullable: true })
  id?: string;

  @Field({ nullable: true })
  short_name?: string;

  @Field({ nullable: true })
  short_name_display?: string;
}

@ObjectType()
export class BackgroundType {
  @Field({ nullable: true })
  id?: string;

  @Field({ nullable: true })
  constant_name?: string;
}

@ObjectType()
export class LanguageType {
  @Field({ nullable: true })
  id?: string;

  @Field({ nullable: true })
  constant_name?: string;
}

@ObjectType()
export class SdgTargetParentType {
  @Field({ nullable: true })
  id?: string;

  @Field(() => Int, { nullable: true })
  sdg_goal_no?: number;

  @Field({ nullable: true })
  short_name?: string;
}

@ObjectType()
export class SdgTargetType {
  @Field({ nullable: true })
  id?: string;

  @Field({ nullable: true })
  target?: string;

  @Field({ nullable: true })
  target_id?: string;

  @Field(() => SdgTargetParentType, { nullable: true })
  parent?: SdgTargetParentType;
}

@ObjectType()
export class SdgInfoType {
  @Field({ nullable: true })
  id?: string;

  @Field(() => SdgTargetType, { nullable: true })
  sdg_target?: SdgTargetType;
}

@ObjectType()
export class OrganisationTypeType {
  @Field({ nullable: true })
  id?: string;

  @Field({ nullable: true })
  name?: string;
}

@ObjectType()
export class CompanyType {
  @Field({ nullable: true })
  id?: string;

  @Field({ nullable: true })
  name?: string;

  @Field(() => OrganisationTypeType, { nullable: true })
  organisation_type?: OrganisationTypeType;
}

@ObjectType()
export class BranchType {
  @Field({ nullable: true })
  name?: string;

  @Field(() => CompanyType, { nullable: true })
  company?: CompanyType;
}

@ObjectType()
export class DurationTypeType {
  @Field({ nullable: true })
  duration_type?: string;
}

@ObjectType()
export class TagType {
  @Field({ nullable: true })
  id?: string;

  @Field({ nullable: true })
  name?: string;
}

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
  experience_type?: string;

  @Field({ nullable: true })
  is_remote?: boolean;

  @Field({ nullable: true })
  remote_opportunity?: boolean;

  @Field({ nullable: true })
  earliest_start_date?: string;

  @Field({ nullable: true })
  latest_end_date?: string;

  @Field({ nullable: true })
  applications_close_date?: string;

  @Field({ nullable: true })
  date_opened?: string;

  @Field(() => Int, { nullable: true })
  available_slots?: number;

  @Field(() => Int, { nullable: true })
  available_openings?: number;

  @Field(() => Int, { nullable: true })
  applications_count?: number;

  @Field(() => Int, { nullable: true })
  applicants_count?: number;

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

  @Field(() => BranchType, { nullable: true })
  branch?: BranchType;

  @Field(() => [ManagerType], { nullable: true })
  managers?: ManagerType[];

  @Field(() => [ProgrammeType], { nullable: true })
  programmes?: ProgrammeType[];

  @Field(() => [BackgroundType], { nullable: true })
  backgrounds?: BackgroundType[];

  @Field(() => [LanguageType], { nullable: true })
  languages?: LanguageType[];

  @Field(() => [TagType], { nullable: true })
  tag_lists?: TagType[];

  @Field(() => SdgInfoType, { nullable: true })
  sdg_info?: SdgInfoType;

  @Field(() => DurationTypeType, { nullable: true })
  opportunity_duration_type?: DurationTypeType;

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
