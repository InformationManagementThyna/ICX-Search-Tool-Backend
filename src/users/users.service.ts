// src/users/users.service.ts
import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import * as bcrypt from 'bcrypt';
import {
  User,
  UserDocument,
  UserRole,
  UserDepartment,
} from './schemas/user.schema';
import { CreateUserInput, UpdateUserInput } from './dto/user.types';

const SALT_ROUNDS = 12;

// Map role → allowed department (null = no department)
const ROLE_DEPARTMENT_MAP: Record<UserRole, UserDepartment | null> = {
  [UserRole.LCP]: null,
  [UserRole.LCVP_IGT]: UserDepartment.IGT,
  [UserRole.LCVP_IGV]: UserDepartment.IGV,
  [UserRole.LCVP_IM]: UserDepartment.IM,
  [UserRole.MOGX_SPECIALIST]: UserDepartment.IM,
  [UserRole.BCX_SPECIALIST]: UserDepartment.IM,
};

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  // ─── helpers ──────────────────────────────────────────────────────────────

  private resolveDepartment(
    role: UserRole,
    provided?: UserDepartment | null,
  ): UserDepartment | null {
    return ROLE_DEPARTMENT_MAP[role] ?? null;
  }

  private mapUser(doc: any) {
    const obj = doc.toObject ? doc.toObject() : doc;
    return {
      ...obj,
      _id: obj._id.toString(),
      createdAt: obj.createdAt
        ? new Date(obj.createdAt).toISOString()
        : undefined,
      updatedAt: obj.updatedAt
        ? new Date(obj.updatedAt).toISOString()
        : undefined,
    };
  }

  // ─── find helpers (used by auth) ──────────────────────────────────────────

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.toLowerCase().trim() }).exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    if (!isValidObjectId(id)) return null;
    return this.userModel.findById(id).exec();
  }

  async updateRefreshToken(userId: string, hash: string | null): Promise<void> {
    await this.userModel
      .findByIdAndUpdate(userId, { refreshTokenHash: hash })
      .exec();
  }

  // ─── CRUD (admin only) ────────────────────────────────────────────────────

  async create(input: CreateUserInput) {
    const existing = await this.findByEmail(input.email);
    if (existing) throw new ConflictException('Email already in use');

    const department = this.resolveDepartment(input.role, input.department);
    const hashed = await bcrypt.hash(input.password, SALT_ROUNDS);

    const user = new this.userModel({
      email: input.email.toLowerCase().trim(),
      password: hashed,
      fullName: input.fullName,
      role: input.role,
      department,
      isActive: true,
      refreshTokenHash: null,
    });

    const saved = await user.save();
    return this.mapUser(saved);
  }

  async findAll() {
    const users = await this.userModel.find().sort({ createdAt: -1 }).exec();
    return users.map((u) => this.mapUser(u));
  }

  async findOne(id: string) {
    if (!isValidObjectId(id)) throw new NotFoundException('User not found');
    const user = await this.userModel.findById(id).exec();
    if (!user) throw new NotFoundException('User not found');
    return this.mapUser(user);
  }

  async update(id: string, input: UpdateUserInput) {
    if (!isValidObjectId(id)) throw new NotFoundException('User not found');

    const patch: any = { ...input };

    // If role is being updated, auto-fix department
    if (input.role) {
      patch.department = this.resolveDepartment(input.role);
    }

    const updated = await this.userModel
      .findByIdAndUpdate(id, patch, { new: true, runValidators: true })
      .exec();
    if (!updated) throw new NotFoundException('User not found');
    return this.mapUser(updated);
  }

  async remove(id: string) {
    if (!isValidObjectId(id)) throw new NotFoundException('User not found');
    const deleted = await this.userModel.findByIdAndDelete(id).exec();
    if (!deleted) throw new NotFoundException('User not found');
    return { deleted: true };
  }

  // ─── seed (called from script) ────────────────────────────────────────────

  async seedAdmin(email: string, password: string, fullName: string) {
    const existing = await this.findByEmail(email);
    if (existing) {
      console.log(`Admin ${email} already exists — skipping seed.`);
      return;
    }
    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    await this.userModel.create({
      email: email.toLowerCase().trim(),
      password: hashed,
      fullName,
      role: UserRole.LCVP_IM,
      department: UserDepartment.IM,
      isActive: true,
      refreshTokenHash: null,
    });
    console.log(`✅ Admin user ${email} created.`);
  }
}
