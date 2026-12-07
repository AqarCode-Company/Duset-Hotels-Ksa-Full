import { ConflictException, UnauthorizedException } from '@nestjs/common'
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
    },
  }
}

const config = (staffEmails: string[] = []): AuthConfig => ({
  jwtSecret: 'test-secret-that-is-long-enough-1234567890',
  tokenTtl: '1h',
  staffEmails,
  cookie: { name: 'duset_session', secure: false, sameSite: 'lax', domain: null },
  allowedOrigins: [],
})

describe('AuthService', () => {
  let prisma: ReturnType<typeof fakePrisma>
  let jwt: JwtService
  let service: AuthService

  const build = (staffEmails: string[] = []) => {
    prisma = fakePrisma()
    jwt = new JwtService({ secret: config().jwtSecret, signOptions: { expiresIn: '1h' } })
    service = new AuthService(
      prisma as unknown as PrismaService,
      new PasswordService(),
      jwt,
      config(staffEmails),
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

  it('gives an allowlisted email a staff account', async () => {
    build(['manager@duset.com'])

    const staff = await service.register({
      name: 'Manager',
      email: 'manager@duset.com',
      password: 'correct horse',
    })
    const guest = await service.register({
      name: 'Guest',
      email: 'guest@example.com',
      password: 'correct horse',
    })

    expect(staff.user.role).toBe('staff')
    expect(guest.user.role).toBe('guest')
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

    const wrongPassword = service.login({ email: 'noura@example.com', password: 'wrong horse' })
    const unknownEmail = service.login({ email: 'nobody@example.com', password: 'correct horse' })

    await expect(wrongPassword).rejects.toBeInstanceOf(UnauthorizedException)
    await expect(unknownEmail).rejects.toBeInstanceOf(UnauthorizedException)
    await expect(wrongPassword).rejects.toThrow('Invalid email or password')
    await expect(unknownEmail).rejects.toThrow('Invalid email or password')
  })

  it('reads the account back for the guard, with its role', async () => {
    build(['manager@duset.com'])
    await service.register({ name: 'Manager', email: 'manager@duset.com', password: 'correct horse' })

    await expect(service.findAuthenticatedUser('user-1')).resolves.toMatchObject({
      id: 'user-1',
      email: 'manager@duset.com',
      role: 'staff',
    })
    await expect(service.findAuthenticatedUser('user-404')).rejects.toBeInstanceOf(UnauthorizedException)
  })
})
