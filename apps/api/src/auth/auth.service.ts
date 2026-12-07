import { BadRequestException, ConflictException, Inject, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { createHash, randomBytes } from 'node:crypto'
import { Prisma } from '@prisma/client'
import type { AuthUser } from '@duset/shared'
import { PrismaService } from '../prisma/prisma.service.js'
import { AUTH_CONFIG, type AuthConfig } from './auth.config.js'
import type { ChangeEmailDto, ChangePasswordDto, LoginDto, RegisterDto } from './auth.dto.js'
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

/** A short, non-reversible fingerprint of a password hash, stored in the session token. */
const passwordFingerprint = (passwordHash: string): string =>
  createHash('sha256').update(passwordHash).digest('base64url').slice(0, 16)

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

    const user = await this.createUser({
      email,
      name: dto.name.trim(),
      phone: (dto.phone ?? '').trim(),
      passwordHash: await this.passwords.hash(dto.password),
      // Public sign-up only ever makes guests. Staff accounts come from the
      // admin bootstrap (npm run admin:create), never from this endpoint.
      role: 'GUEST',
    })

    return {
      user: toAuthUser(user),
      token: await this.sign(user),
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
      token: await this.sign(user),
      signedInAt: Date.now(),
    }
  }

  /**
   * Changes the password after checking the current one. Every session signed
   * with the old password stops working, so the caller gets a fresh one back.
   */
  async changePassword(userId: string, dto: ChangePasswordDto): Promise<IssuedSession> {
    const user = await this.requireUserWithPassword(userId, dto.currentPassword)
    if (dto.newPassword === dto.currentPassword) {
      throw new BadRequestException('Choose a password different from the current one')
    }

    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await this.passwords.hash(dto.newPassword) },
    })
    return { user: toAuthUser(updated), token: await this.sign(updated), signedInAt: Date.now() }
  }

  /** Changes the sign-in email after checking the password. */
  async changeEmail(userId: string, dto: ChangeEmailDto): Promise<AuthUser> {
    const user = await this.requireUserWithPassword(userId, dto.currentPassword)
    const email = dto.newEmail.trim().toLowerCase()
    if (email === user.email) {
      throw new BadRequestException('That is already the email on this account')
    }
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new ConflictException('An account with that email already exists')
    }

    let updated
    try {
      updated = await this.prisma.user.update({ where: { id: user.id }, data: { email } })
    } catch (error) {
      // The check above can pass a moment before someone else claims the
      // address; the unique index is the real guard, so answer 409, not 500.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('An account with that email already exists')
      }
      throw error
    }
    return toAuthUser(updated)
  }

  /** Used by the guard on every authenticated request. */
  async findAuthenticatedUser(id: string, passwordVersion?: string): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findUnique({ where: { id } })
    if (!user) {
      throw new UnauthorizedException('This account no longer exists')
    }
    // A token carries a fingerprint of the password it was signed under, so
    // changing the password ends every older session.
    if (passwordVersion !== undefined && passwordVersion !== passwordFingerprint(user.passwordHash)) {
      throw new UnauthorizedException('Your session has expired, sign in again')
    }

    return { id: user.id, ...toAuthUser(user), role: user.role === 'STAFF' ? 'staff' : 'guest' }
  }

  /**
   * Creates the account, turning the unique-email race into the same 409 the
   * availability check answers with instead of a 500 from the database.
   */
  private async createUser(data: {
    email: string
    name: string
    phone: string
    passwordHash: string
    role: 'GUEST' | 'STAFF'
  }) {
    try {
      return await this.prisma.user.create({ data })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('An account with that email already exists')
      }
      throw error
    }
  }

  private sign(user: { id: string; email: string; role: string; passwordHash: string }): Promise<string> {
    return this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
      pv: passwordFingerprint(user.passwordHash),
    })
  }

  /** The account, once the password it was asked to confirm checks out. */
  private async requireUserWithPassword(userId: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      throw new UnauthorizedException('This account no longer exists')
    }
    if (!(await this.passwords.verify(password, user.passwordHash))) {
      // 400, not 401: the session is fine, the typed password is not.
      throw new BadRequestException('The current password is not correct')
    }
    return user
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= this.passwords.hash(randomBytes(16).toString('hex'))
    return this.dummyHash
  }
}
