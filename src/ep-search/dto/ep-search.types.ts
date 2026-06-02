// src/ep-search/dto/ep-search.types.ts
import { ObjectType, Field, ID } from '@nestjs/graphql';

// ─── Person Profile (shown once at the top) ───────────────────────────────────

@ObjectType()
export class PersonProfile {
  @Field(() => ID)
  id!: string | number;

  @Field({ nullable: true })
  full_name?: string;

  @Field({ nullable: true })
  first_name?: string;

  @Field({ nullable: true })
  last_name?: string;

  @Field({ nullable: true })
  home_lc?: string;

  @Field({ nullable: true })
  home_mc?: string;

  @Field({ nullable: true })
  date_of_birth?: string;

  @Field(() => [String], { nullable: true })
  nationalities?: string[];

  @Field(() => [String], { nullable: true })
  skills?: string[];

  @Field(() => [String], { nullable: true })
  backgrounds?: string[];

  @Field(() => [String], { nullable: true })
  languages?: string[];
}

// ─── Application Cards ────────────────────────────────────────────────────────

// ✅ REALIZED / FINISHED / COMPLETED — full details
@ObjectType()
export class RealExperienceCard {
  @Field(() => ID, { nullable: true })
  application_id?: string | number;

  @Field({ nullable: true })
  status?: string;

  @Field({ nullable: true })
  opportunity_title?: string;

  @Field({ nullable: true })
  organisation?: string;

  @Field({ nullable: true })
  experience_start_date?: string;

  @Field({ nullable: true })
  experience_end_date?: string;

  @Field({ nullable: true })
  date_realized?: string;

  @Field({ nullable: true })
  date_approved?: string;

  @Field({ nullable: true })
  slot_start_date?: string;

  @Field({ nullable: true })
  slot_end_date?: string;

  @Field({ nullable: true })
  programme?: string;

  @Field({ nullable: true })
  host_lc?: string;

  @Field({ nullable: true })
  message?: string;
}

// ⏳ APPROVED — medium details
@ObjectType()
export class ApprovedCard {
  @Field(() => ID, { nullable: true })
  application_id?: string | number;

  @Field({ nullable: true })
  status?: string;

  @Field({ nullable: true })
  opportunity_title?: string;

  @Field({ nullable: true })
  date_approved?: string;

  @Field({ nullable: true })
  slot_start_date?: string;

  @Field({ nullable: true })
  slot_end_date?: string;

  @Field({ nullable: true })
  programme?: string;

  @Field({ nullable: true })
  message?: string;
}

// ✋ ACCEPTED — medium details
@ObjectType()
export class AcceptedCard {
  @Field(() => ID, { nullable: true })
  application_id?: string | number;

  @Field({ nullable: true })
  status?: string;

  @Field({ nullable: true })
  opportunity_title?: string;

  @Field({ nullable: true })
  date_matched?: string;

  @Field({ nullable: true })
  programme?: string;

  @Field({ nullable: true })
  message?: string;
}

// 💔 REALIZATION BROKEN — medium details
@ObjectType()
export class RealizationBrokenCard {
  @Field(() => ID, { nullable: true })
  application_id?: string | number;

  @Field({ nullable: true })
  status?: string;

  @Field({ nullable: true })
  opportunity_title?: string;

  @Field({ nullable: true })
  date_realized?: string;

  @Field({ nullable: true })
  experience_start_date?: string;

  @Field({ nullable: true })
  experience_end_date?: string;

  @Field({ nullable: true })
  programme?: string;

  @Field({ nullable: true })
  message?: string;
}

// ❌ APPROVAL BROKEN / WITHDRAWN / REJECTED — light details
@ObjectType()
export class CancelledCard {
  @Field(() => ID, { nullable: true })
  application_id?: string | number;

  @Field({ nullable: true })
  status?: string;

  @Field({ nullable: true })
  opportunity_title?: string;

  @Field({ nullable: true })
  programme?: string;

  @Field({ nullable: true })
  message?: string;
}

// ─── Summary ──────────────────────────────────────────────────────────────────

@ObjectType()
export class EpSummary {
  @Field()
  total_applications!: number;

  @Field()
  has_real_experience!: boolean;

  @Field()
  real_experience_count!: number;
}

// ─── Main Result ──────────────────────────────────────────────────────────────

@ObjectType()
export class EpSearchResult {
  @Field()
  found!: boolean;

  @Field({ nullable: true })
  message?: string;

  @Field(() => PersonProfile, { nullable: true })
  person?: PersonProfile;

  @Field(() => EpSummary, { nullable: true })
  summary?: EpSummary;

  // ✅ Real experiences
  @Field(() => [RealExperienceCard], { nullable: true })
  realized?: RealExperienceCard[];

  @Field(() => [RealExperienceCard], { nullable: true })
  finished?: RealExperienceCard[];

  @Field(() => [RealExperienceCard], { nullable: true })
  completed?: RealExperienceCard[];

  // ⏳ Pending
  @Field(() => [ApprovedCard], { nullable: true })
  approved?: ApprovedCard[];

  @Field(() => [AcceptedCard], { nullable: true })
  accepted?: AcceptedCard[];

  // ❌ Broken / cancelled
  @Field(() => [RealizationBrokenCard], { nullable: true })
  realization_broken?: RealizationBrokenCard[];

  @Field(() => [CancelledCard], { nullable: true })
  approval_broken?: CancelledCard[];

  @Field(() => [CancelledCard], { nullable: true })
  withdrawn?: CancelledCard[];

  @Field(() => [CancelledCard], { nullable: true })
  rejected?: CancelledCard[];
}
