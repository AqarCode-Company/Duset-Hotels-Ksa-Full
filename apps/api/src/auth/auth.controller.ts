import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import type { GetMeResponse, LoginResponse, RegisterResponse } from '@duset/shared'
import { AuthService } from './auth.service.js'
import { LoginDto, RegisterDto } from './auth.dto.js'
import { CurrentUser } from './current-user.decorator.js'
import { JwtAuthGuard } from './jwt-auth.guard.js'
import type { AuthenticatedUser } from './auth.types.js'
import { fromAuthenticatedUser } from './auth.mapper.js'

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Create a guest account and sign it in' })
  register(@Body() dto: RegisterDto): Promise<RegisterResponse> {
    return this.auth.register(dto)
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Sign in with email and password' })
  login(@Body() dto: LoginDto): Promise<LoginResponse> {
    return this.auth.login(dto)
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'The signed-in account' })
  me(@CurrentUser() user: AuthenticatedUser): GetMeResponse {
    return { user: fromAuthenticatedUser(user) }
  }
}
