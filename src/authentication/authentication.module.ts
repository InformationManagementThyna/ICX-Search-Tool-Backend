import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PersonsModule } from '../persons/persons.module';
import { AuthenticationService } from './authentication.service';
import { JwtStrategy } from './jwt.strategy';
import { RolesGuard } from './roles.guard';
import { AuthenticationController } from './authentication.controller';

@Module({
  imports: [
    PersonsModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'supersecret_jwt_key_here',
      signOptions: {
        expiresIn: (process.env.JWT_EXPIRATION ?? '3600s') as any,
      },
    }),
  ],
  providers: [AuthenticationService, JwtStrategy, RolesGuard],
  controllers: [AuthenticationController],
  exports: [AuthenticationService],
})
export class AuthenticationModule {}
