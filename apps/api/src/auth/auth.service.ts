import { ConflictException, Inject, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { randomBytes } from 'node:crypto'
import type { AuthUser } from '@duset/shared'
import { PrismaService } from '../prisma/prisma.service.js'
import { AUTH_CONFIG, type AuthConfig } from './auth.config.js'
import type { LoginDto, RegisterDto } from './auth.dto.js'
import { toAuthUser } from './auth.mapper.js'
import type { AuthenticatedUser } from './auth.types.js'
import { PasswordService } from './password.service.js'

/**
 * What sign-in and registration produce. The token never reaches the response
 * body: the controller puts it in an httpOnly cookie.
 */
export interface IssuedSession {
  user: AuthUser
  token: string
  signedInAt: number
}

/** The one message a failed sign-in gets, so it never says which half was wrong. */
const BAD_CREDENTIALS = 'Invalid email or password'

@Injectable()
export class AuthService {
  /** A throwaway hash compared against when the email is unknown, so a miss
   * costs the same time as a wrong password and cannot be timed to find accounts. */
  private dummyHash: Promise<string> | null = null

  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly jwt: JwtService,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async register(dto: RegisterDto): Promise<IssuedSession> {
    const email = dto.email.trim().toLowerCase()

    const existing = await this.prisma.user.findUnique({ where: { email } })
    if (existing) {
      throw new ConflictException('An account with that email already exists')
    }

    const user = await this.prisma.user.create({
      data: {
        email,
        name: dto.name.trim(),
        phone: (dto.phone ?? '').trim(),
        passwordHash: await this.passwords.hash(dto.password),
        role: this.config.staffEmails.includes(email) ? 'STAFF' : 'GUEST',
      },
    })

    return {
      user: toAuthUser(user),
      token: await this.sign(user.id, user.email, user.role),
      signedInAt: Date.now(),
    }
  }

  async login(dto: LoginDto): Promise<IssuedSession> {
    const email = dto.email.trim().toLowerCase()
    const user = await this.prisma.user.findUnique({ where: { email } })

    if (!user) {
      await this.passwords.verify(dto.password, await this.getDummyHash())
      throw new UnauthorizedException(BAD_CREDENTIALS)
    }

    if (!(await this.passwords.verify(dto.password, user.passwordHash))) {
      throw new UnauthorizedException(BAD_CREDENTIALS)
    }

    return {
      user: toAuthUser(user),
      token: await this.sign(user.id, user.email, user.role),
      signedInAt: Date.now(),
    }
  }

  /** Used by the guard on every authenticated request. */
  async findAuthenticatedUser(id: string): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findUnique({ where: { id } })
    if (!user) {
      throw new UnauthorizedException('This account no longer exists')
    }

    return { id: user.id, ...toAuthUser(user), role: user.role === 'STAFF' ? 'staff' : 'guest' }
  }

  private sign(userId: string, email: string, role: string): Promise<string> {
    return this.jwt.signAsync({ sub: userId, email, role })
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= this.passwords.hash(randomBytes(16).toString('hex'))
    return this.dummyHash
  }
}
