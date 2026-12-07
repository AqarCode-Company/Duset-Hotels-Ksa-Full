import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { AuthModule } from './auth/auth.module.js'
import { BookingsModule } from './bookings/bookings.module.js'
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
    AuthModule,
    BookingsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
