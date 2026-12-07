import { describe, expect, it } from 'vitest'
import { HealthController } from './health.controller.js'

describe('HealthController', () => {
  it('reports ok with a numeric uptime', () => {
    const response = new HealthController().check()

    expect(response.status).toBe('ok')
    expect(typeof response.uptime).toBe('number')
    expect(response.uptime).toBeGreaterThanOrEqual(0)
  })
})
