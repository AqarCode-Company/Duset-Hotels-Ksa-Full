import { HttpException, HttpStatus, Injectable } from '@nestjs/common'

interface Window {
  count: number
  resetAt: number
}

/**
 * A small in-memory limit on how often one key may try a password.
 *
 * The password endpoints are the only gate to an account, and scrypt makes each
 * attempt cost real CPU, so unlimited guessing is both an account risk and a way
 * to burn the server. This counts attempts per key (address plus email) in a
 * fixed window and refuses the rest with 429.
 *
 * It is per process on purpose: no dependency, no shared store. A serverless
 * deployment runs several instances, so the effective limit is per instance;
 * a shared counter (Redis) would tighten it further.
 */
@Injectable()
export class AttemptLimiter {
  private readonly windows = new Map<string, Window>()

  /** Records one attempt for `key`; throws 429 once `limit` is passed in the window. */
  hit(key: string, limit: number, windowMs: number, now = Date.now()): void {
    this.prune(now)

    const existing = this.windows.get(key)
    if (!existing || existing.resetAt <= now) {
      this.windows.set(key, { count: 1, resetAt: now + windowMs })
      return
    }

    existing.count += 1
    if (existing.count > limit) {
      const retryAfter = Math.max(Math.ceil((existing.resetAt - now) / 1000), 1)
      throw new HttpException(
        `Too many attempts. Try again in ${Math.ceil(retryAfter / 60)} minute(s).`,
        HttpStatus.TOO_MANY_REQUESTS,
      )
    }
  }

  /** Forgets a key, so a successful sign-in does not count against the person. */
  reset(key: string): void {
    this.windows.delete(key)
  }

  private prune(now: number): void {
    // Bounded memory: drop expired windows instead of growing forever.
    if (this.windows.size < 1000) return
    for (const [key, window] of this.windows) {
      if (window.resetAt <= now) this.windows.delete(key)
    }
  }
}
