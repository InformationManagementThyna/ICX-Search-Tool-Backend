// src/users/dto/user.types.ts
import {
  ObjectType,
  Field,
  ID,
  InputType,
  registerEnumType,
} from '@nestjs/graphql';
import { UserRole, UserDepartment } from '../schemas/user.schema';

registerEnumType(UserRole, {
  name: 'UserRole',
  description: 'AIESEC LC roles',
});

registerEnumType(UserDepartment, {
  name: 'UserDepartment',
  description: 'AIESEC LC departments',
});

@ObjectType()
export class UserType {
  @Field(() => ID)
  _id!: string;

  @Field()
  email!: string;

  @Field()
  fullName!: string;

  @Field(() => UserRole)
  role!: UserRole;

  @Field(() => UserDepartment, { nullable: true })
  department!: UserDepartment | null;

  @Field()
  isActive!: boolean;

  @Field({ nullable: true })
  createdAt?: string;

  @Field({ nullable: true })
  updatedAt?: string;
}

@InputType()
export class CreateUserInput {
  @Field()
  email!: string;

  @Field()
  password!: string;

  @Field()
  fullName!: string;

  @Field(() => UserRole)
  role!: UserRole;

  @Field(() => UserDepartment, { nullable: true })
  department?: UserDepartment | null;
}

@InputType()
export class UpdateUserInput {
  @Field({ nullable: true })
  fullName?: string;

  @Field(() => UserRole, { nullable: true })
  role?: UserRole;

  @Field(() => UserDepartment, { nullable: true })
  department?: UserDepartment | null;

  @Field({ nullable: true })
  isActive?: boolean;
}

@ObjectType()
export class DeleteUserResult {
  @Field()
  deleted!: boolean;
}
