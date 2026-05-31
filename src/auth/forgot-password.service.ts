// src/auth/forgot-password.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from '../users/schemas/user.schema';
import { MailService } from '../mail/mail.service';

const CODE_EXPIRY_MS = 45 * 1000; // 45 seconds
const PASSWORD_SALT_ROUNDS = 12;

// Password strength: min 8 chars, uppercase, lowercase, number, special char
const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&._\-#^()+={}\[\]|:;<>,])[A-Za-z\d@$!%*?&._\-#^()+={}\[\]|:;<>,]{8,}$/;

function generateCode(): string {
  // 6-digit cryptographically random code
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return String(array[0] % 1000000).padStart(6, '0');
}

@Injectable()
export class ForgotPasswordService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly mailService: MailService,
  ) {}

  // ─── Step 1: request reset — send code to email ───────────────────────────

  async requestReset(
    email: string,
  ): Promise<{ success: boolean; message: string }> {
    const user = await this.userModel
      .findOne({ email: email.toLowerCase().trim() })
      .exec();

    // Always return same message to prevent email enumeration
    if (!user || !user.isActive) {
      throw new BadRequestException('There is a problem — please try again.');
    }

    const code = generateCode();
    const expiresAt = new Date(Date.now() + CODE_EXPIRY_MS);

    await this.userModel.findByIdAndUpdate(user._id, {
      resetCode: code,
      resetCodeExpiresAt: expiresAt,
      resetCodeUsed: false,
    });

    await this.mailService.sendResetCode(user.email, code);

    return {
      success: true,
      message: 'A verification code has been sent to your email.',
    };
  }

  // ─── Step 2: verify code ──────────────────────────────────────────────────

  async verifyCode(
    email: string,
    code: string,
  ): Promise<{ success: boolean; message: string }> {
    const user = await this.userModel
      .findOne({ email: email.toLowerCase().trim() })
      .exec();

    if (!user) {
      throw new BadRequestException('There is a problem — please try again.');
    }

    this.validateCode(user, code);

    return { success: true, message: 'Code verified successfully.' };
  }

  // ─── Step 3: reset password ───────────────────────────────────────────────

  async resetPassword(
    email: string,
    code: string,
    newPassword: string,
    confirmPassword: string,
    meta: { ip?: string; userAgent?: string },
  ): Promise<{ success: boolean; message: string }> {
    // Check passwords match
    if (newPassword !== confirmPassword) {
      throw new BadRequestException('Passwords are not identical.');
    }

    // Check password strength
    if (!PASSWORD_REGEX.test(newPassword)) {
      throw new BadRequestException(
        'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character (@$!%*?&. etc).',
      );
    }

    const user = await this.userModel
      .findOne({ email: email.toLowerCase().trim() })
      .exec();

    if (!user) {
      throw new BadRequestException('There is a problem — please try again.');
    }

    // Validate code (throws if invalid/expired/used)
    this.validateCode(user, code);

    // Hash new password
    const hashed = await bcrypt.hash(newPassword, PASSWORD_SALT_ROUNDS);

    // Mark code as used + update password + invalidate refresh token
    await this.userModel.findByIdAndUpdate(user._id, {
      password: hashed,
      resetCode: null,
      resetCodeExpiresAt: null,
      resetCodeUsed: true,
      refreshTokenHash: null, // force re-login everywhere
    });

    // Send confirmation email
    const time = new Date().toLocaleString('en-GB', {
      timeZone: 'Africa/Tunis',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'short',
    });

    await this.mailService.sendPasswordChangedConfirmation(user.email, {
      ip: meta.ip,
      userAgent: meta.userAgent,
      time,
    });

    return {
      success: true,
      message: 'Password reset successfully. You can now log in.',
    };
  }

  // ─── private: validate code helper ───────────────────────────────────────

  private validateCode(user: UserDocument, code: string): void {
    if (!user.resetCode || !user.resetCodeExpiresAt) {
      throw new BadRequestException(
        'No reset code found. Please request a new one.',
      );
    }

    if (user.resetCodeUsed) {
      throw new BadRequestException('This code has already been used.');
    }

    if (new Date() > new Date(user.resetCodeExpiresAt)) {
      throw new BadRequestException(
        'Code has expired. Please request a new one.',
      );
    }

    if (user.resetCode !== code.trim()) {
      throw new BadRequestException('Wrong code. Please try again.');
    }
  }
}
