// src/auth/auth.service.ts
import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import type { StringValue } from 'ms';
import { UsersService } from '../users/users.service';
import { JwtPayload } from './jwt.strategy';

const REFRESH_SALT_ROUNDS = 12;

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ─── token generators ─────────────────────────────────────────────────────

  private buildPayload(user: any): JwtPayload {
    return {
      sub: user._id?.toString() ?? user.userId,
      email: user.email,
      role: user.role,
      department: user.department ?? null,
    };
  }

  private signAccessToken(payload: JwtPayload): string {
    return this.jwtService.sign(payload, {
      secret: this.config.get<string>('JWT_SECRET')!,
      expiresIn: (this.config.get<string>('JWT_EXPIRES_IN') ||
        '15m') as StringValue,
    });
  }

  private signRefreshToken(payload: JwtPayload): string {
    return this.jwtService.sign(payload, {
      secret: this.config.get<string>('JWT_REFRESH_SECRET')!,
      expiresIn: (this.config.get<string>('JWT_REFRESH_EXPIRES_IN') ||
        '7d') as StringValue,
    });
  }

  private async buildTokenPair(user: any) {
    const payload = this.buildPayload(user);
    const accessToken = this.signAccessToken(payload);
    const refreshToken = this.signRefreshToken(payload);

    // Hash and store refresh token
    const hash = await bcrypt.hash(refreshToken, REFRESH_SALT_ROUNDS);
    await this.usersService.updateRefreshToken(
      user._id?.toString() ?? user.userId,
      hash,
    );

    return { accessToken, refreshToken };
  }

  // ─── login ────────────────────────────────────────────────────────────────

  async login(email: string, password: string) {
    const userDoc = await this.usersService.findByEmail(email);

    if (!userDoc) {
      // Constant-time compare even on not-found to prevent timing attacks
      await bcrypt.compare(
        password,
        '$2b$12$placeholderhashthatisnotreal000000000000000',
      );
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!userDoc.isActive) {
      throw new ForbiddenException('Account is deactivated');
    }

    const passwordValid = await bcrypt.compare(password, userDoc.password);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const user = {
      _id: userDoc._id.toString(),
      email: userDoc.email,
      fullName: userDoc.fullName,
      role: userDoc.role,
      department: userDoc.department,
      isActive: userDoc.isActive,
    };

    const { accessToken, refreshToken } = await this.buildTokenPair(user);

    return {
      accessToken,
      refreshToken,
      user,
    };
  }

  // ─── refresh ──────────────────────────────────────────────────────────────

  async refreshTokens(userId: string) {
    const userDoc = await this.usersService.findById(userId);
    if (!userDoc || !userDoc.isActive) {
      throw new UnauthorizedException('Access denied');
    }

    const user = {
      _id: userDoc._id.toString(),
      email: userDoc.email,
      fullName: userDoc.fullName,
      role: userDoc.role,
      department: userDoc.department,
      isActive: userDoc.isActive,
    };

    const { accessToken, refreshToken } = await this.buildTokenPair(user);
    return { accessToken, refreshToken };
  }

  // ─── logout ───────────────────────────────────────────────────────────────

  async logout(userId: string): Promise<{ success: boolean }> {
    await this.usersService.updateRefreshToken(userId, null);
    return { success: true };
  }

  // ─── me ───────────────────────────────────────────────────────────────────

  async getMe(userId: string) {
    const userDoc = await this.usersService.findById(userId);
    if (!userDoc || !userDoc.isActive) {
      throw new UnauthorizedException('User not found');
    }
    const obj = userDoc.toObject ? userDoc.toObject() : userDoc;
    return {
      _id: obj._id.toString(),
      email: obj.email,
      fullName: obj.fullName,
      role: obj.role,
      department: obj.department ?? null,
      isActive: obj.isActive,
      createdAt: obj.createdAt
        ? new Date(obj.createdAt).toISOString()
        : undefined,
      updatedAt: obj.updatedAt
        ? new Date(obj.updatedAt).toISOString()
        : undefined,
    };
  }
}
