import { HttpException } from '@nestjs/common'
import { describe, expect, it } from 'vitest'
import { AttemptLimiter } from './attempt-limiter.js'

const statusOf = (call: () => void): number => {
  try {
    call()
    return 200
  } catch (error) {
    return error instanceof HttpException ? error.getStatus() : 0
  }
}

describe('AttemptLimiter', () => {
  it('allows the limit and refuses the next one with 429', () => {
    const limiter = new AttemptLimiter()
    for (let i = 0; i < 3; i += 1) expect(statusOf(() => limiter.hit('k', 3, 60_000))).toBe(200)
    expect(statusOf(() => limiter.hit('k', 3, 60_000))).toBe(429)
  })

  it('says how long to wait', () => {
    const limiter = new AttemptLimiter()
    limiter.hit('k', 1, 120_000)
    try {
      limiter.hit('k', 1, 120_000)
      expect.unreachable('the second attempt should have been refused')
    } catch (error) {
      expect((error as HttpException).message).toMatch(/2 minute\(s\)/)
    }
  })

  it('starts a fresh window once the old one has passed', () => {
    const limiter = new AttemptLimiter()
    const start = 1_000_000
    limiter.hit('k', 1, 60_000, start)
    expect(statusOf(() => limiter.hit('k', 1, 60_000, start + 30_000))).toBe(429)
    expect(statusOf(() => limiter.hit('k', 1, 60_000, start + 60_000))).toBe(200)
  })

  it('counts each key on its own', () => {
    const limiter = new AttemptLimiter()
    limiter.hit('a', 1, 60_000)
    expect(statusOf(() => limiter.hit('a', 1, 60_000))).toBe(429)
    expect(statusOf(() => limiter.hit('b', 1, 60_000))).toBe(200)
  })

  it('forgets a key that is reset', () => {
    const limiter = new AttemptLimiter()
    limiter.hit('k', 1, 60_000)
    limiter.reset('k')
    expect(statusOf(() => limiter.hit('k', 1, 60_000))).toBe(200)
  })
})
