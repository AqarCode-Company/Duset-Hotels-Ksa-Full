import { Body, Controller, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common'
import { ApiCookieAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger'
import type {
  CancelBookingResponse,
  CreateBookingResponse,
  GetBookingResponse,
  ListBookingsResponse,
} from '@duset/shared'
import { CurrentUser } from '../auth/current-user.decorator.js'
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js'
import type { AuthenticatedUser } from '../auth/auth.types.js'
import { CreateBookingDto } from './bookings.dto.js'
import { BookingsService } from './bookings.service.js'

@ApiTags('bookings')
@ApiCookieAuth('duset_session')
@UseGuards(JwtAuthGuard)
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post()
  @ApiOperation({ summary: 'Book a room for a stay; the API computes every amount' })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBookingDto,
  ): Promise<CreateBookingResponse> {
    return { booking: await this.bookings.create(user, dto) }
  }

  @Get()
  @ApiQuery({ name: 'scope', required: false, enum: ['mine', 'all'] })
  @ApiOperation({ summary: 'Your reservations, or every reservation for staff' })
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('scope') scope?: string,
  ): Promise<ListBookingsResponse> {
    if (scope === 'all') {
      this.bookings.assertCanListAll(user)
      return { bookings: await this.bookings.listAll() }
    }
    return { bookings: await this.bookings.listForUser(user.id) }
  }

  @Get(':id')
  @ApiOperation({ summary: 'One reservation by its reference' })
  async get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<GetBookingResponse> {
    return { booking: await this.bookings.findOne(user, id) }
  }

  @Post(':id/cancel')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cancel a reservation' })
  async cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<CancelBookingResponse> {
    return { booking: await this.bookings.cancel(user, id) }
  }
}
