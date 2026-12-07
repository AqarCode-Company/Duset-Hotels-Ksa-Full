import { Controller, Get, Param } from '@nestjs/common'
import { ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger'
import type { GetRoomResponse, ListRoomsResponse } from '@duset/shared'
import { RoomsService } from './rooms.service.js'

@ApiTags('rooms')
@Controller('rooms')
export class RoomsController {
  constructor(private readonly rooms: RoomsService) {}

  @Get()
  @ApiOperation({ summary: 'List room types, in the order the site shows them' })
  @ApiOkResponse({ description: 'Room types with their bilingual content and amenities' })
  async list(): Promise<ListRoomsResponse> {
    return { rooms: await this.rooms.findAll() }
  }

  @Get(':slug')
  @ApiOperation({ summary: 'One room type by slug' })
  @ApiParam({ name: 'slug', example: 'deluxe-room' })
  @ApiOkResponse({ description: 'The room type' })
  @ApiNotFoundResponse({ description: 'No room type has that slug' })
  async get(@Param('slug') slug: string): Promise<GetRoomResponse> {
    return { room: await this.rooms.findBySlug(slug) }
  }
}
