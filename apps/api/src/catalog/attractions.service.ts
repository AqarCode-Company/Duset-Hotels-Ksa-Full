import { Injectable } from '@nestjs/common'
import type { Attraction } from '@duset/shared'
import { PrismaService } from '../prisma/prisma.service.js'
import { toAttraction } from './catalog.mapper.js'

@Injectable()
export class AttractionsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Every nearby attraction, in the order the site lists them. */
  async findAll(): Promise<Attraction[]> {
    const attractions = await this.prisma.attraction.findMany({ orderBy: { position: 'asc' } })

    return attractions.map(toAttraction)
  }
}
