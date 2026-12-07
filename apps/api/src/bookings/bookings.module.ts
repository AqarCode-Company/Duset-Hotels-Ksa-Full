import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module.js'
import { BookingsController } from './bookings.controller.js'
import { BookingsService } from './bookings.service.js'

/** Reservations. Every route needs a signed-in account. */
@Module({
  imports: [AuthModule],
  controllers: [BookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
