import { Module } from '@nestjs/common'
import { AmenitiesController } from './amenities.controller.js'
import { AmenitiesService } from './amenities.service.js'
import { AttractionsController } from './attractions.controller.js'
import { AttractionsService } from './attractions.service.js'
import { GalleryController } from './gallery.controller.js'
import { GalleryService } from './gallery.service.js'
import { RoomsController } from './rooms.controller.js'
import { RoomsService } from './rooms.service.js'

/** Read-only catalog: rooms, amenities, attractions and the gallery. */
@Module({
  controllers: [RoomsController, AmenitiesController, AttractionsController, GalleryController],
  providers: [RoomsService, AmenitiesService, AttractionsService, GalleryService],
})
export class CatalogModule {}
