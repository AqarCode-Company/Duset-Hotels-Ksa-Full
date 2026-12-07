import type {
  Amenity as AmenityRow,
  Attraction as AttractionRow,
  GalleryImage as GalleryImageRow,
  Prisma,
} from '@prisma/client'
import type {
  Amenity,
  Attraction,
  GalleryCategory,
  GalleryImage,
  RoomCatalogItem,
} from '@duset/shared'

/** A room row with its amenity links loaded, as the services query it. */
export type RoomWithAmenities = Prisma.RoomGetPayload<{
  include: { amenities: { include: { amenity: true } } }
}>

/** A gallery section with its images loaded, as the service queries it. */
export type GalleryCategoryWithImages = Prisma.GalleryCategoryGetPayload<{
  include: { images: true }
}>

export const toAmenity = (row: AmenityRow): Amenity => ({
  slug: row.slug,
  nameEn: row.nameEn,
  nameAr: row.nameAr,
  icon: row.icon,
  isCore: row.isCore,
  position: row.position,
})

export const toRoomCatalogItem = (row: RoomWithAmenities): RoomCatalogItem => ({
  id: row.id,
  slug: row.slug,
  nameEn: row.nameEn,
  nameAr: row.nameAr,
  taglineEn: row.taglineEn,
  taglineAr: row.taglineAr,
  descriptionEn: row.descriptionEn,
  descriptionAr: row.descriptionAr,
  tagsEn: row.tagsEn,
  tagsAr: row.tagsAr,
  image: row.image,
  gallery: row.gallery,
  pricePerNightMinor: row.pricePerNightMinor,
  currency: row.currency,
  position: row.position,
  amenities: row.amenities
    .map((link) => link.amenity)
    .sort((a, b) => a.position - b.position)
    .map(toAmenity),
})

export const toAttraction = (row: AttractionRow): Attraction => ({
  slug: row.slug,
  nameEn: row.nameEn,
  nameAr: row.nameAr,
  image: row.image,
  mapsUrl: row.mapsUrl,
  distanceEn: row.distanceEn,
  distanceAr: row.distanceAr,
  position: row.position,
})

export const toGalleryImage = (row: GalleryImageRow): GalleryImage => ({
  url: row.url,
  position: row.position,
})

export const toGalleryCategory = (row: GalleryCategoryWithImages): GalleryCategory => ({
  slug: row.slug,
  nameEn: row.nameEn,
  nameAr: row.nameAr,
  position: row.position,
  images: [...row.images]
    .sort((a, b) => a.position - b.position)
    .map(toGalleryImage),
})

export const roomInclude = {
  amenities: { include: { amenity: true } },
} as const

export const galleryInclude = { images: true } as const
