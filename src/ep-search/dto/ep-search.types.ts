// src/ep-search/dto/ep-search.types.ts
import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType()
export class LcSummary {
  @Field(() => ID, { nullable: true })
  id?: string | number;

  @Field({ nullable: true })
  name?: string;
}

@ObjectType()
export class OrganisationSummary {
  @Field(() => ID, { nullable: true })
  id?: string | number;

  @Field({ nullable: true })
  name?: string;
}

@ObjectType()
export class PersonSummary {
  @Field(() => ID)
  id!: string | number;

  @Field({ nullable: true })
  first_name?: string;

  @Field({ nullable: true })
  last_name?: string;

  @Field({ nullable: true })
  full_name?: string;

  @Field({ nullable: true })
  email?: string;
}

@ObjectType()
export class OpportunitySummary {
  @Field(() => ID, { nullable: true })
  id?: string | number;

  @Field({ nullable: true })
  title?: string;

  @Field(() => OrganisationSummary, { nullable: true })
  organisation?: OrganisationSummary;

  @Field(() => LcSummary, { nullable: true })
  host_lc?: LcSummary;
}

@ObjectType()
export class SlotSummary {
  @Field(() => ID, { nullable: true })
  id?: string | number;

  @Field({ nullable: true })
  title?: string;

  @Field({ nullable: true })
  start_date?: string;

  @Field({ nullable: true })
  end_date?: string;
}

@ObjectType()
export class ExchangeMeta {
  @Field({ nullable: true })
  host_name?: string;

  @Field({ nullable: true })
  manager_name?: string;

  @Field({ nullable: true })
  manager_number?: string;

  @Field({ nullable: true })
  date_matched?: string;

  @Field({ nullable: true })
  date_approved?: string;

  @Field({ nullable: true })
  date_realized?: string;

  @Field({ nullable: true })
  system_comments?: string;

  @Field({ nullable: true })
  testimonial?: string;
}

@ObjectType()
export class ExchangeSummary {
  @Field(() => ID, { nullable: true })
  application_id?: string | number;

  @Field(() => ID, { nullable: true })
  id?: string | number;

  @Field({ nullable: true })
  created_at?: string;

  @Field({ nullable: true })
  current_status?: string;

  @Field({ nullable: true })
  status?: string;

  @Field({ nullable: true })
  experience_start_date?: string;

  @Field({ nullable: true })
  experience_end_date?: string;

  @Field({ nullable: true })
  date_matched?: string;

  @Field({ nullable: true })
  date_approved?: string;

  @Field({ nullable: true })
  date_realized?: string;

  @Field({ nullable: true })
  matched_or_rejected_at?: string;

  @Field(() => LcSummary, { nullable: true })
  host_lc?: LcSummary;

  @Field({ nullable: true })
  host_lc_name?: string;

  @Field(() => ExchangeMeta, { nullable: true })
  meta?: ExchangeMeta;

  @Field(() => OpportunitySummary, { nullable: true })
  opportunity?: OpportunitySummary;

  @Field(() => SlotSummary, { nullable: true })
  slot?: SlotSummary;

  @Field(() => PersonSummary, { nullable: true })
  person?: PersonSummary;
}

@ObjectType()
export class EpSearchResult {
  @Field()
  found!: boolean;

  @Field({ nullable: true })
  message?: string;

  @Field(() => PersonSummary, { nullable: true })
  person?: PersonSummary;

  @Field(() => [ExchangeSummary], { nullable: true })
  exchanges?: ExchangeSummary[];
}
