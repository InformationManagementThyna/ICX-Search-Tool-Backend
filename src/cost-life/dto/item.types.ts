// src/cost-life/dto/item.types.ts
import { ObjectType, Field, ID, Float, InputType } from '@nestjs/graphql';

@ObjectType()
export class ItemType {
  @Field(() => ID)
  _id!: string;

  @Field({ nullable: true })
  name?: string;

  @Field(() => Float, { nullable: true })
  price?: number;

  @Field({ nullable: true })
  currency?: string;

  @Field({ nullable: true })
  image?: string;

  @Field({ nullable: true })
  createdAt?: string;

  @Field({ nullable: true })
  updatedAt?: string;
}

@InputType()
export class CreateItemInput {
  @Field({ nullable: true })
  name?: string;

  @Field(() => Float, { nullable: true })
  price?: number;

  @Field({ nullable: true })
  currency?: string;

  @Field({ nullable: true })
  image?: string;
}

@InputType()
export class UpdateItemInput {
  @Field({ nullable: true })
  name?: string;

  @Field(() => Float, { nullable: true })
  price?: number;

  @Field({ nullable: true })
  currency?: string;

  @Field({ nullable: true })
  image?: string;
}

@ObjectType()
export class DeleteItemResult {
  @Field()
  deleted!: boolean;
}
