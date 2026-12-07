import { BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { beforeEach, describe, expect, it } from 'vitest'
import type { PrismaService } from '../prisma/prisma.service.js'
import type { AuthConfig } from './auth.config.js'
import { AuthService } from './auth.service.js'
import { PasswordService } from './password.service.js'

type Row = {
  id: string
  email: string
  passwordHash: string
  name: string
  phone: string
  role: 'GUEST' | 'STAFF'
  createdAt: Date
}

/** Just enough of PrismaService for the auth paths, in memory. */
const fakePrisma = () => {
  const users: Row[] = []
  return {
    users,
    user: {
      findUnique: async ({ where }: { where: { email?: string; id?: string } }) =>
        users.find((user) => (where.email ? user.email === where.email : user.id === where.id)) ?? null,
      create: async ({ data }: { data: Omit<Row, 'id' | 'createdAt' | 'role'> & { role?: Row['role'] } }) => {
        const row: Row = {
          id: `user-${users.length + 1}`,
          createdAt: new Date('2026-12-01T09:00:00Z'),
          role: data.role ?? 'GUEST',
          email: data.email,
          passwordHash: data.passwordHash,
          name: data.name,
          phone: data.phone ?? '',
        }
        users.push(row)
        return row
      },
      update: async ({ where, data }: { where: { id: string }; data: Partial<Row> }) => {
        const row = users.find((user) => user.id === where.id)
        if (!row) throw new Error('no such user')
        Object.assign(row, data)
        return row
      },
    },
  }
}

const config = (): AuthConfig => ({
  jwtSecret: 'test-secret-that-is-long-enough-1234567890',
  tokenTtl: '1h',
  cookie: { name: 'duset_session', secure: false, sameSite: 'lax', domain: null },
  allowedOrigins: [],
})

describe('AuthService', () => {
  let prisma: ReturnType<typeof fakePrisma>
  let jwt: JwtService
  let service: AuthService

  const build = () => {
    prisma = fakePrisma()
    jwt = new JwtService({ secret: config().jwtSecret, signOptions: { expiresIn: '1h' } })
    service = new AuthService(
      prisma as unknown as PrismaService,
      new PasswordService(),
      jwt,
      config(),
    )
  }

  beforeEach(() => build())

  it('registers a guest, stores a hash and returns a usable token', async () => {
    const result = await service.register({
      name: '  Noura Al-Harbi ',
      email: ' Noura@Example.com ',
      password: 'correct horse',
      phone: '+966500000000',
    })

    expect(result.user).toEqual({
      name: 'Noura Al-Harbi',
      email: 'noura@example.com',
      phone: '+966500000000',
      memberSince: new Date('2026-12-01T09:00:00Z').getTime(),
      role: 'guest',
    })
    expect(prisma.users[0]?.passwordHash).not.toContain('correct horse')
    await expect(jwt.verifyAsync(result.token)).resolves.toMatchObject({
      sub: 'user-1',
      email: 'noura@example.com',
      role: 'GUEST',
    })
  })

  it('refuses a second account on the same email, whatever the case', async () => {
    await service.register({ name: 'Noura', email: 'noura@example.com', password: 'correct horse' })

    await expect(
      service.register({ name: 'Someone else', email: 'NOURA@example.com', password: 'another one' }),
    ).rejects.toBeInstanceOf(ConflictException)
  })

  it('only ever registers guests, whatever the email looks like', async () => {
    const result = await service.register({
      name: 'Manager',
      email: 'manager@duset.com',
      password: 'correct horse',
    })

    expect(result.user.role).toBe('guest')
    expect(prisma.users[0]?.role).toBe('GUEST')
  })

  it('signs in with the right password', async () => {
    await service.register({ name: 'Noura', email: 'noura@example.com', password: 'correct horse' })

    const result = await service.login({ email: 'NOURA@example.com', password: 'correct horse' })

    expect(result.user.email).toBe('noura@example.com')
    expect(result.signedInAt).toBeGreaterThan(0)
    await expect(jwt.verifyAsync(result.token)).resolves.toMatchObject({ sub: 'user-1' })
  })

  it('answers a wrong password and an unknown email the same way', async () => {
    await service.register({ name: 'Noura', email: 'noura@example.com', password: 'correct horse' })

    // One at a time: two promises started together can reject before either is
    // awaited, and Node reports that as an unhandled rejection.
    await expect(service.login({ email: 'noura@example.com', password: 'wrong horse' })).rejects.toBeInstanceOf(
      UnauthorizedException,
    )
    await expect(service.login({ email: 'noura@example.com', password: 'wrong horse' })).rejects.toThrow(
      'Invalid email or password',
    )
    await expect(service.login({ email: 'nobody@example.com', password: 'correct horse' })).rejects.toBeInstanceOf(
      UnauthorizedException,
    )
    await expect(service.login({ email: 'nobody@example.com', password: 'correct horse' })).rejects.toThrow(
      'Invalid email or password',
    )
  })

  it('reads the account back for the guard, with its role', async () => {
    await service.register({ name: 'Manager', email: 'manager@duset.com', password: 'correct horse' })
    prisma.users[0]!.role = 'STAFF'

    await expect(service.findAuthenticatedUser('user-1')).resolves.toMatchObject({
      id: 'user-1',
      email: 'manager@duset.com',
      role: 'staff',
    })
    await expect(service.findAuthenticatedUser('user-404')).rejects.toBeInstanceOf(UnauthorizedException)
  })

  describe('account changes', () => {
    const register = () =>
      service.register({ name: 'Noura', email: 'noura@example.com', password: 'correct horse' })

    it('changes the password after checking the current one, and signs the new one in', async () => {
      const first = await register()
      const userId = prisma.users[0]!.id

      const changed = await service.changePassword(userId, {
        currentPassword: 'correct horse',
        newPassword: 'a brand new passphrase',
      })

      await expect(service.login({ email: 'noura@example.com', password: 'correct horse' })).rejects.toBeInstanceOf(
        UnauthorizedException,
      )
      await expect(
        service.login({ email: 'noura@example.com', password: 'a brand new passphrase' }),
      ).resolves.toMatchObject({ user: { email: 'noura@example.com' } })
      expect(changed.token).not.toBe(first.token)
    })

    it('ends the sessions signed under the old password but keeps the new one', async () => {
      const first = await register()
      const userId = prisma.users[0]!.id
      const oldClaims = await jwt.verifyAsync<{ pv: string }>(first.token)
      await expect(service.findAuthenticatedUser(userId, oldClaims.pv)).resolves.toMatchObject({ id: userId })

      const changed = await service.changePassword(userId, {
        currentPassword: 'correct horse',
        newPassword: 'a brand new passphrase',
      })

      await expect(service.findAuthenticatedUser(userId, oldClaims.pv)).rejects.toBeInstanceOf(UnauthorizedException)
      const newClaims = await jwt.verifyAsync<{ pv: string }>(changed.token)
      await expect(service.findAuthenticatedUser(userId, newClaims.pv)).resolves.toMatchObject({ id: userId })
    })

    it('refuses a wrong current password with a 400, not a 401', async () => {
      await register()
      const userId = prisma.users[0]!.id

      await expect(
        service.changePassword(userId, { currentPassword: 'not it', newPassword: 'a brand new passphrase' }),
      ).rejects.toBeInstanceOf(BadRequestException)
      await expect(
        service.changeEmail(userId, { currentPassword: 'not it', newEmail: 'new@example.com' }),
      ).rejects.toBeInstanceOf(BadRequestException)
    })

    it('refuses a new password equal to the current one', async () => {
      await register()
      await expect(
        service.changePassword(prisma.users[0]!.id, { currentPassword: 'correct horse', newPassword: 'correct horse' }),
      ).rejects.toBeInstanceOf(BadRequestException)
    })

    it('changes the email, lower-cased, and the account signs in with it', async () => {
      await register()
      const userId = prisma.users[0]!.id

      const user = await service.changeEmail(userId, { currentPassword: 'correct horse', newEmail: ' New@Example.COM ' })

      expect(user.email).toBe('new@example.com')
      await expect(service.login({ email: 'new@example.com', password: 'correct horse' })).resolves.toBeTruthy()
      await expect(service.login({ email: 'noura@example.com', password: 'correct horse' })).rejects.toBeInstanceOf(
        UnauthorizedException,
      )
    })

    it('refuses an email another account already uses, and the same email again', async () => {
      await register()
      await service.register({ name: 'Sara', email: 'sara@example.com', password: 'correct horse' })
      const userId = prisma.users[0]!.id

      await expect(
        service.changeEmail(userId, { currentPassword: 'correct horse', newEmail: 'SARA@example.com' }),
      ).rejects.toBeInstanceOf(ConflictException)
      await expect(
        service.changeEmail(userId, { currentPassword: 'correct horse', newEmail: 'noura@example.com' }),
      ).rejects.toBeInstanceOf(BadRequestException)
    })
  })
})
