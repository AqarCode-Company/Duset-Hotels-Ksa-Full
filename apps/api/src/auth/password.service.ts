import { Injectable } from '@nestjs/common'
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCallback) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: { N: number; r: number; p: number; maxmem: number },
) => Promise<Buffer>

/** scrypt cost. Stored with every hash so the cost can be raised later. */
const PARAMS = { N: 16384, r: 8, p: 1 } as const
const KEY_LENGTH = 64
const SALT_LENGTH = 16
/** scrypt needs 128 * N * r bytes; the Node default (32 MB) is not enough. */
const MAX_MEMORY = 64 * 1024 * 1024

/**
 * Password hashing with Node's own scrypt.
 *
 * No native module and no extra dependency, and the stored format carries the
 * cost parameters (`scrypt$N$r$p$salt$hash`) so hashes made with today's cost
 * keep verifying after the cost is raised.
 */
@Injectable()
export class PasswordService {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(SALT_LENGTH)
    const derived = await this.derive(password, salt, PARAMS)
    return [
      'scrypt',
      PARAMS.N,
      PARAMS.r,
      PARAMS.p,
      salt.toString('base64url'),
      derived.toString('base64url'),
    ].join('$')
  }

  async verify(password: string, stored: string): Promise<boolean> {
    const parts = stored.split('$')
    if (parts.length !== 6 || parts[0] !== 'scrypt') return false

    const [, n, r, p, saltB64, hashB64] = parts
    const salt = Buffer.from(saltB64 ?? '', 'base64url')
    const expected = Buffer.from(hashB64 ?? '', 'base64url')
    if (salt.length === 0 || expected.length === 0) return false

    const derived = await this.derive(password, salt, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
    })

    // Lengths always match here, but timingSafeEqual throws when they do not.
    return derived.length === expected.length && timingSafeEqual(derived, expected)
  }

  private async derive(
    password: string,
    salt: Buffer,
    params: { N: number; r: number; p: number },
  ): Promise<Buffer> {
    return scrypt(password, salt, KEY_LENGTH, { ...params, maxmem: MAX_MEMORY })
  }
}
