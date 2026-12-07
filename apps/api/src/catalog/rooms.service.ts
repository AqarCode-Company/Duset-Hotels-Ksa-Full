import { Injectable, NotFoundException } from '@nestjs/common'
import type { RoomCatalogItem } from '@duset/shared'
import { PrismaService } from '../prisma/prisma.service.js'
import { roomInclude, toRoomCatalogItem } from './catalog.mapper.js'

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Every room type, in the order the site lists them. */
  async findAll(): Promise<RoomCatalogItem[]> {
    const rooms = await this.prisma.room.findMany({
      orderBy: { position: 'asc' },
      include: roomInclude,
    })

    return rooms.map(toRoomCatalogItem)
  }

  /** One room by its URL slug. Throws 404 when the slug is unknown. */
  async findBySlug(slug: string): Promise<RoomCatalogItem> {
    const room = await this.prisma.room.findUnique({
      where: { slug },
      include: roomInclude,
    })

    if (!room) {
      throw new NotFoundException(`Room "${slug}" not found`)
    }

    return toRoomCatalogItem(room)
  }
}
