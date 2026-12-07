import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtModule } from '@nestjs/jwt'
import type { SignOptions } from 'jsonwebtoken'
import { AUTH_CONFIG, readAuthConfig } from './auth.config.js'
import { AuthController } from './auth.controller.js'
import { AuthService } from './auth.service.js'
import { JwtAuthGuard } from './jwt-auth.guard.js'
import { AttemptLimiter } from './attempt-limiter.js'
import { PasswordService } from './password.service.js'

/**
 * Accounts and sessions. `JwtModule` and the guard are exported so any module
 * that guards a route verifies the same cookie with the same secret.
 */
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const auth = readAuthConfig(config)
        return {
          secret: auth.jwtSecret,
          // JWT_TTL is a duration string ("7d", "12h"); jsonwebtoken types it
          // as a template literal, so the env string is narrowed here.
          signOptions: { expiresIn: auth.tokenTtl as SignOptions['expiresIn'] },
        }
      },
    }),
  ],
  controllers: [AuthController],
  providers: [
    PasswordService,
    AttemptLimiter,
    AuthService,
    JwtAuthGuard,
    {
      provide: AUTH_CONFIG,
      inject: [ConfigService],
      useFactory: readAuthConfig,
    },
  ],
  // AUTH_CONFIG is exported so a guarded module (bookings) can build the guard.
  exports: [AuthService, JwtAuthGuard, JwtModule, AUTH_CONFIG],
})
export class AuthModule {}
