import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import type { Request } from 'express'
import { AUTH_CONFIG, type AuthConfig } from './auth.config.js'
import { AuthService } from './auth.service.js'
import type { AuthenticatedUser } from './auth.types.js'
import { CSRF_HEADER, csrfMatches, isStateChanging, readCookie } from './session-cookie.js'

export type RequestWithSession = Request & { user?: AuthenticatedUser; sessionToken?: string }

/**
 * Verifies the session cookie and puts the account on the request.
 *
 * The token lives in an httpOnly cookie, so a script on the page cannot read
 * it. A cookie is also sent by the browser on requests another site triggers,
 * so every state-changing request has to pass two more checks: its Origin, when
 * the browser sends one and a CORS_ORIGIN allowlist is set, must be on the
 * list; and it must carry the session's CSRF token in `X-CSRF-Token`.
 *
 * The account is read from the database on every request, so a deleted account
 * or a changed role takes effect immediately instead of when the token expires.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly auth: AuthService,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithSession>()
    const token = readCookie(request.headers.cookie, this.config.cookie.name)

    if (!token) {
      throw new UnauthorizedException('Sign in to continue')
    }

    let payload: { sub?: string; pv?: string }
    try {
      payload = await this.jwt.verifyAsync<{ sub?: string; pv?: string }>(token)
    } catch {
      throw new UnauthorizedException('Your session has expired, sign in again')
    }

    if (!payload.sub) {
      throw new UnauthorizedException('Your session has expired, sign in again')
    }

    if (isStateChanging(request.method)) {
      this.assertSameSiteIntent(request, token)
    }

    request.user = await this.auth.findAuthenticatedUser(payload.sub, payload.pv ?? '')
    request.sessionToken = token
    return true
  }

  private assertSameSiteIntent(request: Request, token: string): void {
    const origin = request.headers.origin
    if (origin && this.config.allowedOrigins.length > 0 && !this.config.allowedOrigins.includes(origin)) {
      throw new ForbiddenException('This origin is not allowed to change your account')
    }

    const presented = request.headers[CSRF_HEADER]
    const value = Array.isArray(presented) ? presented[0] : presented
    if (!csrfMatches(this.config.jwtSecret, token, value)) {
      throw new ForbiddenException('CSRF token missing or invalid')
    }
  }
}
