// src/currency/dto/convert.types.ts
import { ObjectType, Field, Float, InputType } from '@nestjs/graphql';

@InputType()
export class ConvertInput {
  @Field()
  from!: string;

  @Field()
  to!: string;

  @Field(() => Float)
  amount!: number;
}

@ObjectType()
export class ConvertResult {
  @Field()
  from!: string;

  @Field()
  to!: string;

  @Field(() => Float)
  amount!: number;

  @Field(() => Float)
  rate!: number;

  @Field(() => Float)
  converted!: number;

  @Field()
  source!: string;

  @Field()
  fetchedAt!: string;
}
