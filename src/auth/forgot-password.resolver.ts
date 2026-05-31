// src/auth/forgot-password.resolver.ts
import { Resolver, Mutation, Args, Context } from '@nestjs/graphql';
import { ForgotPasswordService } from './forgot-password.service';
import {
  ForgotPasswordInput,
  ForgotPasswordResult,
  VerifyResetCodeInput,
  VerifyCodeResult,
  ResetPasswordInput,
  ResetPasswordResult,
} from './dto/forgot-password.types';

@Resolver()
export class ForgotPasswordResolver {
  constructor(private readonly forgotPasswordService: ForgotPasswordService) {}

  // ─── Step 1: request reset code ──────────────────────────────────────────

  @Mutation(() => ForgotPasswordResult, { name: 'forgotPassword' })
  async forgotPassword(
    @Args('input') input: ForgotPasswordInput,
  ): Promise<ForgotPasswordResult> {
    return this.forgotPasswordService.requestReset(input.email);
  }

  // ─── Step 2: verify the code ─────────────────────────────────────────────

  @Mutation(() => VerifyCodeResult, { name: 'verifyResetCode' })
  async verifyResetCode(
    @Args('input') input: VerifyResetCodeInput,
  ): Promise<VerifyCodeResult> {
    return this.forgotPasswordService.verifyCode(input.email, input.code);
  }

  // ─── Step 3: reset password ───────────────────────────────────────────────

  @Mutation(() => ResetPasswordResult, { name: 'resetPassword' })
  async resetPassword(
    @Args('input') input: ResetPasswordInput,
    @Context() context: any,
  ): Promise<ResetPasswordResult> {
    const req = context?.req;
    const ip =
      req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
      req?.socket?.remoteAddress ||
      'Unknown';
    const userAgent = req?.headers?.['user-agent'] || 'Unknown';

    return this.forgotPasswordService.resetPassword(
      input.email,
      input.code,
      input.newPassword,
      input.confirmPassword,
      { ip, userAgent },
    );
  }
}
