import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res, UseGuards } from '@nestjs/common'
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { JwtService } from '@nestjs/jwt'
import type { Response } from 'express'
import type {
  ChangeEmailResponse,
  ChangePasswordResponse,
  GetMeResponse,
  LoginResponse,
  RegisterResponse,
} from '@duset/shared'
import { AUTH_CONFIG, type AuthConfig } from './auth.config.js'
import { AuthService, type IssuedSession } from './auth.service.js'
import { ChangeEmailDto, ChangePasswordDto, LoginDto, RegisterDto } from './auth.dto.js'
import { CurrentUser } from './current-user.decorator.js'
import { JwtAuthGuard, type RequestWithSession } from './jwt-auth.guard.js'
import type { AuthenticatedUser } from './auth.types.js'
import { fromAuthenticatedUser } from './auth.mapper.js'
import { assertAllowedOrigin, cookieOptions, csrfTokenFor, requestHosts } from './session-cookie.js'
import { AttemptLimiter } from './attempt-limiter.js'

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  /** Ten tries per quarter hour is far more than a person needs, and few enough
   * that guessing is hopeless. */
  private static readonly PASSWORD_LIMIT = 10
  /** The same window, but counted per address across every email: the email in
   * the body is the caller's choice, so a per-email limit alone is bypassed by
   * sending a different address each time. Thirty still leaves an office or a
   * shared connection room to sign in. */
  private static readonly ADDRESS_LIMIT = 30
  private static readonly PASSWORD_WINDOW_MS = 15 * 60 * 1000

  constructor(
    private readonly auth: AuthService,
    private readonly jwt: JwtService,
    private readonly limiter: AttemptLimiter,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  private addressOf(request: RequestWithSession): string {
    return request.ip ?? request.socket?.remoteAddress ?? 'unknown'
  }

  private keyFor(request: RequestWithSession, email: string): string {
    return `${this.addressOf(request)}|${email.trim().toLowerCase()}`
  }

  @Post('register')
  @ApiOperation({ summary: 'Create a guest account and sign it in (sets the session cookie)' })
  async register(
    @Body() dto: RegisterDto,
    @Req() request: RequestWithSession,
    @Res({ passthrough: true }) res: Response,
  ): Promise<RegisterResponse> {
    this.guardPasswordAttempt(request, dto.email)
    const session = await this.auth.register(dto)
    this.limiter.reset(this.keyFor(request, dto.email))
    return { user: session.user, csrfToken: this.startSession(res, session) }
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Sign in with email and password (sets the session cookie)' })
  async login(
    @Body() dto: LoginDto,
    @Req() request: RequestWithSession,
    @Res({ passthrough: true }) res: Response,
  ): Promise<LoginResponse> {
    this.guardPasswordAttempt(request, dto.email)
    const session = await this.auth.login(dto)
    this.limiter.reset(this.keyFor(request, dto.email))
    return { user: session.user, csrfToken: this.startSession(res, session), signedInAt: session.signedInAt }
  }

  /**
   * Ends the session by clearing the cookie. It needs no session and no CSRF
   * token, so an expired session can still clear its stale cookie; the Origin
   * check is what stops another site from signing a visitor out at will.
   */
  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Sign out (clears the session cookie)' })
  logout(@Req() request: RequestWithSession, @Res({ passthrough: true }) res: Response): void {
    assertAllowedOrigin(
      request.headers.origin,
      this.config.allowedOrigins,
      requestHosts(request.headers),
    )
    res.clearCookie(this.config.cookie.name, cookieOptions(this.config.cookie))
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiCookieAuth('duset_session')
  @ApiOperation({ summary: 'The signed-in account, with a fresh CSRF token' })
  me(@CurrentUser() user: AuthenticatedUser, @Req() request: RequestWithSession): GetMeResponse {
    return {
      user: fromAuthenticatedUser(user),
      csrfToken: csrfTokenFor(this.config.jwtSecret, request.sessionToken ?? ''),
    }
  }

  @Post('change-password')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiCookieAuth('duset_session')
  @ApiOperation({ summary: 'Change your password (needs the current one); other sessions end' })
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
    @Req() request: RequestWithSession,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ChangePasswordResponse> {
    this.guardPasswordAttempt(request, user.email)
    const session = await this.auth.changePassword(user.id, dto)
    return { user: session.user, csrfToken: this.startSession(res, session) }
  }

  @Post('change-email')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiCookieAuth('duset_session')
  @ApiOperation({ summary: 'Change the email you sign in with (needs the current password)' })
  async changeEmail(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangeEmailDto,
    @Req() request: RequestWithSession,
  ): Promise<ChangeEmailResponse> {
    this.guardPasswordAttempt(request, user.email)
    return { user: await this.auth.changeEmail(user.id, dto) }
  }

  /** Origin check plus the password attempt limits, for every route that takes a password. */
  private guardPasswordAttempt(request: RequestWithSession, email: string): void {
    assertAllowedOrigin(
      request.headers.origin,
      this.config.allowedOrigins,
      requestHosts(request.headers),
    )
    this.limiter.hit(
      this.keyFor(request, email),
      AuthController.PASSWORD_LIMIT,
      AuthController.PASSWORD_WINDOW_MS,
    )
    this.limiter.hit(
      `address|${this.addressOf(request)}`,
      AuthController.ADDRESS_LIMIT,
      AuthController.PASSWORD_WINDOW_MS,
    )
  }

  /** Sets the httpOnly cookie and returns the CSRF token for the response body. */
  private startSession(res: Response, session: IssuedSession): string {
    const decoded = this.jwt.decode<{ exp?: number } | null>(session.token)
    const maxAge = decoded?.exp ? Math.max(decoded.exp * 1000 - Date.now(), 0) : undefined
    res.cookie(this.config.cookie.name, session.token, cookieOptions(this.config.cookie, maxAge))
    return csrfTokenFor(this.config.jwtSecret, session.token)
  }
}
