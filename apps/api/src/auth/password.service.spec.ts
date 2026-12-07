import { describe, expect, it } from 'vitest'
import { PasswordService } from './password.service.js'

describe('PasswordService', () => {
  const passwords = new PasswordService()

  it('verifies the password it hashed', async () => {
    const stored = await passwords.hash('correct horse battery')

    expect(stored.startsWith('scrypt$')).toBe(true)
    expect(stored).not.toContain('correct horse battery')
    await expect(passwords.verify('correct horse battery', stored)).resolves.toBe(true)
  })

  it('rejects a different password', async () => {
    const stored = await passwords.hash('correct horse battery')
    await expect(passwords.verify('correct horse batterY', stored)).resolves.toBe(false)
    await expect(passwords.verify('', stored)).resolves.toBe(false)
  })

  it('salts every hash, so two accounts with one password differ', async () => {
    const [first, second] = await Promise.all([
      passwords.hash('same password'),
      passwords.hash('same password'),
    ])

    expect(first).not.toBe(second)
    await expect(passwords.verify('same password', first)).resolves.toBe(true)
    await expect(passwords.verify('same password', second)).resolves.toBe(true)
  })

  it('refuses a malformed hash instead of throwing', async () => {
    for (const stored of ['', 'plain-text', 'scrypt$1$2$3', 'bcrypt$16384$8$1$abc$def']) {
      await expect(passwords.verify('anything', stored)).resolves.toBe(false)
    }
  })
})
