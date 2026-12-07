import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common'
import { PrismaClient } from '@prisma/client'

/**
 * Prisma client wrapper.
 *
 * It deliberately does not connect on boot: `new PrismaClient()` opens a
 * connection lazily on the first query, so the API starts (and /health answers)
 * without a database. Call `connect()` from the first feature that needs it.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name)

  constructor() {
    super({ log: ['warn', 'error'] })
  }

  async connect(): Promise<void> {
    await this.$connect()
    this.logger.log('Prisma connected')
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect()
  }
}
