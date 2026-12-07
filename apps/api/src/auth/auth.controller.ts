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
import { cookieOptions, csrfTokenFor } from './session-cookie.js'

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly jwt: JwtService,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  @Post('register')
  @ApiOperation({ summary: 'Create a guest account and sign it in (sets the session cookie)' })
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<RegisterResponse> {
    const session = await this.auth.register(dto)
    return { user: session.user, csrfToken: this.startSession(res, session) }
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Sign in with email and password (sets the session cookie)' })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response): Promise<LoginResponse> {
    const session = await this.auth.login(dto)
    return { user: session.user, csrfToken: this.startSession(res, session), signedInAt: session.signedInAt }
  }

  /**
   * Ends the session by clearing the cookie. It needs no session and no CSRF
   * token: the worst a forged call can do is sign a visitor out, and an expired
   * session must still be able to clear its stale cookie.
   */
  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Sign out (clears the session cookie)' })
  logout(@Res({ passthrough: true }) res: Response): void {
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
    @Res({ passthrough: true }) res: Response,
  ): Promise<ChangePasswordResponse> {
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
  ): Promise<ChangeEmailResponse> {
    return { user: await this.auth.changeEmail(user.id, dto) }
  }

  /** Sets the httpOnly cookie and returns the CSRF token for the response body. */
  private startSession(res: Response, session: IssuedSession): string {
    const decoded = this.jwt.decode<{ exp?: number } | null>(session.token)
    const maxAge = decoded?.exp ? Math.max(decoded.exp * 1000 - Date.now(), 0) : undefined
    res.cookie(this.config.cookie.name, session.token, cookieOptions(this.config.cookie, maxAge))
    return csrfTokenFor(this.config.jwtSecret, session.token)
  }
}
