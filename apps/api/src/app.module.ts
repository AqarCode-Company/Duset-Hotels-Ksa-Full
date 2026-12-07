import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { CatalogModule } from './catalog/catalog.module.js'
import { HealthController } from './health/health.controller.js'
import { PrismaModule } from './prisma/prisma.module.js'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // apps/api/.env — the same file Prisma reads for DATABASE_URL.
      envFilePath: '.env',
    }),
    PrismaModule,
    CatalogModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
