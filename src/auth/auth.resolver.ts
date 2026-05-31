// src/auth/auth.resolver.ts
import { Resolver, Mutation, Query, Args, ID, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import {
  AuthPayload,
  LoginInput,
  RefreshPayload,
  LogoutResult,
} from './dto/auth.types';
import {
  UserType,
  CreateUserInput,
  UpdateUserInput,
  DeleteUserResult,
} from '../users/dto/user.types';
import { GqlAuthGuard, GqlRefreshGuard } from './gql-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from './decorators/roles.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import { UserRole } from '../users/schemas/user.schema';

@Resolver()
export class AuthResolver {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  // ─── public: login ────────────────────────────────────────────────────────

  @Mutation(() => AuthPayload, { name: 'login' })
  async login(@Args('input') input: LoginInput): Promise<AuthPayload> {
    const { accessToken, refreshToken, user } = await this.authService.login(
      input.email,
      input.password,
    );
    return { accessToken, refreshToken, user } as AuthPayload;
  }

  // ─── protected: refresh (requires valid refresh token) ───────────────────

  @UseGuards(GqlRefreshGuard)
  @Mutation(() => RefreshPayload, { name: 'refreshTokens' })
  async refreshTokens(@CurrentUser() user: any): Promise<RefreshPayload> {
    return this.authService.refreshTokens(user.userId);
  }

  // ─── protected: logout ────────────────────────────────────────────────────

  @UseGuards(GqlAuthGuard)
  @Mutation(() => LogoutResult, { name: 'logout' })
  async logout(@CurrentUser() user: any): Promise<LogoutResult> {
    return this.authService.logout(user.userId);
  }

  // ─── protected: me ────────────────────────────────────────────────────────

  @UseGuards(GqlAuthGuard)
  @Query(() => UserType, { name: 'me' })
  async me(@CurrentUser() user: any): Promise<UserType> {
    return this.authService.getMe(user.userId) as Promise<UserType>;
  }

  // ─── admin only (LCVP_IM): user management ───────────────────────────────

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles(UserRole.LCVP_IM)
  @Mutation(() => UserType, { name: 'createUser' })
  async createUser(@Args('input') input: CreateUserInput): Promise<UserType> {
    return this.usersService.create(input) as Promise<UserType>;
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles(UserRole.LCVP_IM)
  @Query(() => [UserType], { name: 'users' })
  async getUsers(): Promise<UserType[]> {
    return this.usersService.findAll() as Promise<UserType[]>;
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles(UserRole.LCVP_IM)
  @Query(() => UserType, { name: 'user' })
  async getUser(@Args('id', { type: () => ID }) id: string): Promise<UserType> {
    return this.usersService.findOne(id) as Promise<UserType>;
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles(UserRole.LCVP_IM)
  @Mutation(() => UserType, { name: 'updateUser' })
  async updateUser(
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: UpdateUserInput,
  ): Promise<UserType> {
    return this.usersService.update(id, input) as Promise<UserType>;
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles(UserRole.LCVP_IM)
  @Mutation(() => DeleteUserResult, { name: 'deleteUser' })
  async deleteUser(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<DeleteUserResult> {
    return this.usersService.remove(id);
  }
}
