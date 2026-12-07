import { Injectable } from '@nestjs/common'
import type { GalleryCategory } from '@duset/shared'
import { PrismaService } from '../prisma/prisma.service.js'
import { galleryInclude, toGalleryCategory } from './catalog.mapper.js'

@Injectable()
export class GalleryService {
  constructor(private readonly prisma: PrismaService) {}

  /** Every gallery section with its images, in display order. */
  async findAll(): Promise<GalleryCategory[]> {
    const categories = await this.prisma.galleryCategory.findMany({
      orderBy: { position: 'asc' },
      include: galleryInclude,
    })

    return categories.map(toGalleryCategory)
  }
}
