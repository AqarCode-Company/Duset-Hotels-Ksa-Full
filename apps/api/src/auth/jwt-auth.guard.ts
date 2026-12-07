import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import type { Request } from 'express'
import { AuthService } from './auth.service.js'
import type { AuthenticatedUser } from './auth.types.js'

type RequestWithUser = Request & { user?: AuthenticatedUser }

/**
 * Verifies `Authorization: Bearer <token>` and puts the account on the request.
 *
 * The account is read from the database on every request, so a deleted account
 * or a changed role takes effect immediately instead of when the token expires.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>()
    const header = request.headers.authorization ?? ''
    const [scheme, token] = header.split(' ')

    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      throw new UnauthorizedException('Sign in to continue')
    }

    let payload: { sub?: string }
    try {
      payload = await this.jwt.verifyAsync<{ sub?: string }>(token)
    } catch {
      throw new UnauthorizedException('Your session has expired, sign in again')
    }

    if (!payload.sub) {
      throw new UnauthorizedException('Your session has expired, sign in again')
    }

    request.user = await this.auth.findAuthenticatedUser(payload.sub)
    return true
  }
}
