import { describe, expect, it } from 'vitest'
import { AdminBootstrapError, bootstrapAdmin, type AdminStore } from './bootstrap-admin.js'

const passwords = { hash: async (value: string) => `hashed:${value.length}` }

const fakeStore = (existing: { email: string; role: 'GUEST' | 'STAFF' }[] = []) => {
  const rows = [...existing]
  const created: unknown[] = []
  const store: AdminStore = {
    user: {
      findUnique: async ({ where }) => rows.find((row) => row.email === where.email) ?? null,
      create: async ({ data }) => {
        created.push(data)
        rows.push({ email: data.email, role: data.role })
        return data
      },
    },
  }
  return { store, created }
}

const good = { email: ' Admin@Duset.test ', password: 'a long enough passphrase' }

describe('bootstrapAdmin', () => {
  it('creates a staff account with a hashed password and a lower-cased email', async () => {
    const { store, created } = fakeStore()

    await expect(bootstrapAdmin(store, passwords, good)).resolves.toBe('created')

    expect(created).toEqual([
      {
        email: 'admin@duset.test',
        name: 'Duset Admin',
        phone: '',
        passwordHash: 'hashed:24',
        role: 'STAFF',
      },
    ])
    expect(JSON.stringify(created)).not.toContain(good.password)
  })

  it('is a no-op the second time and never overwrites the stored password', async () => {
    const { store, created } = fakeStore()

    await bootstrapAdmin(store, passwords, good)
    await expect(bootstrapAdmin(store, passwords, { ...good, password: 'a different passphrase 2' })).resolves.toBe(
      'already-exists',
    )

    expect(created).toHaveLength(1)
  })

  it('refuses to turn an existing guest into staff', async () => {
    const { store, created } = fakeStore([{ email: 'admin@duset.test', role: 'GUEST' }])

    await expect(bootstrapAdmin(store, passwords, good)).rejects.toThrow(/exists as a guest/)
    expect(created).toHaveLength(0)
  })

  it('has no default password: both values are required', async () => {
    const { store } = fakeStore()

    await expect(bootstrapAdmin(store, passwords, { email: 'admin@duset.test' })).rejects.toBeInstanceOf(
      AdminBootstrapError,
    )
    await expect(bootstrapAdmin(store, passwords, { password: good.password })).rejects.toBeInstanceOf(
      AdminBootstrapError,
    )
  })

  it('refuses a short password and a malformed email', async () => {
    const { store, created } = fakeStore()

    await expect(bootstrapAdmin(store, passwords, { email: 'admin@duset.test', password: 'short' })).rejects.toThrow(
      /at least 12/,
    )
    await expect(bootstrapAdmin(store, passwords, { email: 'not-an-email', password: good.password })).rejects.toThrow(
      /valid email/,
    )
    expect(created).toHaveLength(0)
  })

  it('error messages never contain the password', async () => {
    const { store } = fakeStore()
    const error: unknown = await bootstrapAdmin(store, passwords, {
      email: 'admin@duset.test',
      password: 'tiny-pass',
    }).then(
      () => null,
      (thrown: unknown) => thrown,
    )
    expect(error).toBeInstanceOf(AdminBootstrapError)
    expect((error as Error).message).not.toContain('tiny-pass')
  })
})
