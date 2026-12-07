import { Injectable } from '@nestjs/common'
import type { Amenity } from '@duset/shared'
import { PrismaService } from '../prisma/prisma.service.js'
import { toAmenity } from './catalog.mapper.js'

@Injectable()
export class AmenitiesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Every amenity, in the order the site lists them. */
  async findAll(): Promise<Amenity[]> {
    const amenities = await this.prisma.amenity.findMany({ orderBy: { position: 'asc' } })

    return amenities.map(toAmenity)
  }
}
