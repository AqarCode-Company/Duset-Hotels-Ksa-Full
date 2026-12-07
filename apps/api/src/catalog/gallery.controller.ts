import { Controller, Get } from '@nestjs/common'
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger'
import type { ListGalleryResponse } from '@duset/shared'
import { GalleryService } from './gallery.service.js'

@ApiTags('gallery')
@Controller('gallery')
export class GalleryController {
  constructor(private readonly gallery: GalleryService) {}

  @Get()
  @ApiOperation({ summary: 'List gallery sections and their images' })
  @ApiOkResponse({ description: 'Gallery sections in display order' })
  async list(): Promise<ListGalleryResponse> {
    return { categories: await this.gallery.findAll() }
  }
}
