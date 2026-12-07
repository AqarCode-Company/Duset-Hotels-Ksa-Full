import { Controller, Get } from '@nestjs/common'
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger'
import type { ListAmenitiesResponse } from '@duset/shared'
import { AmenitiesService } from './amenities.service.js'

@ApiTags('amenities')
@Controller('amenities')
export class AmenitiesController {
  constructor(private readonly amenities: AmenitiesService) {}

  @Get()
  @ApiOperation({ summary: 'List every amenity, with its bilingual name and icon' })
  @ApiOkResponse({ description: 'Amenities in display order' })
  async list(): Promise<ListAmenitiesResponse> {
    return { amenities: await this.amenities.findAll() }
  }
}
