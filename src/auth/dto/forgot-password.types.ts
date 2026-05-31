// src/auth/dto/forgot-password.types.ts
import { InputType, Field, ObjectType } from '@nestjs/graphql';

@InputType()
export class ForgotPasswordInput {
  @Field()
  email!: string;
}

@InputType()
export class VerifyResetCodeInput {
  @Field()
  email!: string;

  @Field()
  code!: string;
}

@InputType()
export class ResetPasswordInput {
  @Field()
  email!: string;

  @Field()
  code!: string;

  @Field()
  newPassword!: string;

  @Field()
  confirmPassword!: string;
}

@ObjectType()
export class ForgotPasswordResult {
  @Field()
  success!: boolean;

  @Field()
  message!: string;
}

@ObjectType()
export class VerifyCodeResult {
  @Field()
  success!: boolean;

  @Field()
  message!: string;
}

@ObjectType()
export class ResetPasswordResult {
  @Field()
  success!: boolean;

  @Field()
  message!: string;
}
