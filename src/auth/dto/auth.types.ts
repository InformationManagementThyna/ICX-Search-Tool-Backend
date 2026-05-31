// src/auth/dto/auth.types.ts
import { ObjectType, Field, InputType } from '@nestjs/graphql';
import { UserType } from '../../users/dto/user.types';

@InputType()
export class LoginInput {
  @Field()
  email!: string;

  @Field()
  password!: string;
}

@ObjectType()
export class AuthPayload {
  @Field()
  accessToken!: string;

  @Field()
  refreshToken!: string;

  @Field(() => UserType)
  user!: UserType;
}

@ObjectType()
export class RefreshPayload {
  @Field()
  accessToken!: string;

  @Field()
  refreshToken!: string;
}

@ObjectType()
export class LogoutResult {
  @Field()
  success!: boolean;
}

@ObjectType()
export class MeType {
  @Field(() => UserType)
  user!: UserType;
}
