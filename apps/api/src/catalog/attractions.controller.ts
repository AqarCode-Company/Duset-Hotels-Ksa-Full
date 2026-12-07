import { Controller, Get } from '@nestjs/common'
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger'
import type { ListAttractionsResponse } from '@duset/shared'
import { AttractionsService } from './attractions.service.js'

@ApiTags('attractions')
@Controller('attractions')
export class AttractionsController {
  constructor(private readonly attractions: AttractionsService) {}

  @Get()
  @ApiOperation({ summary: 'List nearby attractions with their Maps links' })
  @ApiOkResponse({ description: 'Attractions in display order' })
  async list(): Promise<ListAttractionsResponse> {
    return { attractions: await this.attractions.findAll() }
  }
}
