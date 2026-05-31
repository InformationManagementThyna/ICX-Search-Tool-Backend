// src/users/schemas/user.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

export enum UserRole {
  LCP = 'LCP',
  LCVP_IGT = 'LCVP_IGT',
  LCVP_IGV = 'LCVP_IGV',
  LCVP_IM = 'LCVP_IM',
  MOGX_SPECIALIST = 'MOGX_SPECIALIST',
  BCX_SPECIALIST = 'BCX_SPECIALIST',
}

export enum UserDepartment {
  IGV = 'IGV',
  IGT = 'IGT',
  IM = 'IM',
}

@Schema({ collection: 'users', timestamps: true })
export class User {
  @Prop({
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  })
  email!: string;

  @Prop({ type: String, required: true })
  password!: string;

  @Prop({ type: String, required: true, trim: true })
  fullName!: string;

  @Prop({
    type: String,
    enum: Object.values(UserRole),
    required: true,
  })
  role!: UserRole;

  @Prop({
    type: String,
    enum: [...Object.values(UserDepartment), null],
    default: null,
    nullable: true,
  })
  department!: UserDepartment | null;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  @Prop({ type: String, default: null, nullable: true })
  refreshTokenHash!: string | null;

  // ─── password reset fields ────────────────────────────────────────────────

  @Prop({ type: String, default: null, nullable: true })
  resetCode!: string | null;

  @Prop({ type: Date, default: null, nullable: true })
  resetCodeExpiresAt!: Date | null;

  @Prop({ type: Boolean, default: false })
  resetCodeUsed!: boolean;
}

export const UserSchema = SchemaFactory.createForClass(User);
