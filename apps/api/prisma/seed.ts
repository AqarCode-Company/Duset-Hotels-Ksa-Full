/**
 * Catalog seed.
 *
 * Everything here is transcribed from the website's current source data, with
 * nothing added and nothing dropped:
 *   - rooms:      apps/web/src/features/rooms/data/rooms.ts (+ i18n rooms.json)
 *   - rates:      apps/web/src/features/booking/data/pricing.ts
 *   - amenities:  apps/web/src/data/amenities.ts (+ i18n amenities.json)
 *   - attractions apps/web/src/data/attractions.ts (+ i18n attractions.json)
 *   - gallery:    apps/web/src/data/gallery.ts (+ i18n gallery.json)
 *
 * Idempotent: every write is an upsert keyed on a natural key, and join rows or
 * gallery images that are no longer listed are removed, so running it twice
 * leaves the same rows. Run with `npm run prisma:seed` (or `prisma db seed`).
 */
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const img = (file: string): string => `/images/uploads/538/${file}`
const icon = (file: string): string => `/images/uploads/amenities-icons/${file}`

/** Minor units per SAR (halalas). */
const SAR = 100

interface SeedRoom {
  id: string
  slug: string
  nameEn: string
  nameAr: string
  taglineEn: string
  taglineAr: string
  descriptionEn: string
  descriptionAr: string
  tagsEn: string[]
  tagsAr: string[]
  image: string
  gallery: string[]
  /** Nightly rate in SAR, as the site's pricing table states it. */
  rateSar: number
  position: number
  amenitySlugs: string[]
}

/** The set the site renders as "every room includes" (coreFeatures). */
const CORE_AMENITIES = [
  'freeWifi',
  'roomService',
  'dailyHousekeeping',
  'freeParking',
  'cableTv',
  'airConditioner',
  'coffeeMachine',
  'refrigerator',
]

const amenities = [
  { slug: 'freeWifi', nameEn: 'Free Wifi', nameAr: 'واي فاي مجاني', icon: icon('Free-Wifi.webp'), isCore: true },
  { slug: 'roomService', nameEn: 'Room Service', nameAr: 'خدمة الغرف', icon: icon('Room-Service.webp'), isCore: true },
  {
    slug: 'dailyHousekeeping',
    nameEn: 'Daily Housekeeping',
    nameAr: 'تنظيف يومي للغرف',
    icon: icon('Daily-Housekeeping.webp'),
    isCore: true,
  },
  { slug: 'freeParking', nameEn: 'Free Parking', nameAr: 'مواقف مجانية', icon: icon('Free-Parking.webp'), isCore: true },
  { slug: 'cableTv', nameEn: 'Cable TV', nameAr: 'تلفزيون كابل', icon: icon('Cable-TV.webp'), isCore: true },
  { slug: 'bathroom', nameEn: 'Bathroom', nameAr: 'حمّام', icon: icon('Bathroom.webp'), isCore: false },
  {
    slug: 'airConditioner',
    nameEn: 'Air Conditioner',
    nameAr: 'تكييف هواء',
    icon: icon('Air-Conditioner.webp'),
    isCore: true,
  },
  {
    slug: 'welcomeDrinks',
    nameEn: 'Welcome Drinks',
    nameAr: 'مشروبات ترحيبية',
    icon: icon('Welcome-Drinks.webp'),
    isCore: false,
  },
  { slug: 'shower', nameEn: 'Shower', nameAr: 'دش', icon: icon('Shower.webp'), isCore: false },
  { slug: 'laundry', nameEn: 'Laundry', nameAr: 'غسيل الملابس', icon: icon('Laundry.webp'), isCore: false },
  {
    slug: 'refrigerator',
    nameEn: 'Refrigerator',
    nameAr: 'ثلاجة',
    icon: icon('Refrigerator.webp'),
    isCore: true,
  },
  { slug: 'microwave', nameEn: 'Microwave', nameAr: 'ميكروويف', icon: icon('Microwave.webp'), isCore: false },
  {
    slug: 'swimmingPool',
    nameEn: 'Swimming Pool',
    nameAr: 'مسبح',
    icon: icon('Swimming-pool.webp'),
    isCore: false,
  },
  { slug: 'restaurant', nameEn: 'Restaurant', nameAr: 'مطعم', icon: icon('Restaurant.webp'), isCore: false },
  { slug: 'beds', nameEn: 'Beds', nameAr: 'أسرّة', icon: icon('Beds.webp'), isCore: false },
  {
    slug: 'kingSizedBeds',
    nameEn: 'King Sized Beds',
    nameAr: 'أسرّة كينج',
    icon: icon('King-Sized-Beds.webp'),
    isCore: false,
  },
  { slug: 'iron', nameEn: 'Iron', nameAr: 'مكواة', icon: icon('Iron.webp'), isCore: false },
  {
    slug: 'guestLaundry',
    nameEn: 'On Site Guest Laundry',
    nameAr: 'مغسلة ضيوف داخل الفندق',
    icon: icon('On-Site-Guest-Laundry.webp'),
    isCore: false,
  },
  {
    slug: 'coffeeTea',
    nameEn: 'In-Room Coffee and Tea',
    nameAr: 'قهوة وشاي داخل الغرفة',
    icon: icon('In-Room-Coffee-and-Tea.webp'),
    isCore: false,
  },
  {
    slug: 'coffeeMachine',
    nameEn: 'Coffee Machine',
    nameAr: 'آلة قهوة',
    icon: icon('Coffee-Machine.webp'),
    isCore: true,
  },
].map((amenity, index) => ({ ...amenity, position: index + 1 }))

const rooms: SeedRoom[] = [
  {
    id: 'deluxe-room',
    slug: 'deluxe-room',
    nameEn: 'Deluxe Room',
    nameAr: 'غرفة ديلوكس',
    taglineEn: 'King bed · business ready',
    taglineAr: 'سرير كينج · مثالية لرجال الأعمال',
    descriptionEn:
      'Deluxe room, king size bed, 1 bathroom and 2 seats and small table — it is for business guest. A/C, Kitchen, microwave, stove, cupboard.',
    descriptionAr:
      'غرفة ديلوكس — سرير كينج، حمّام واحد ومقعدان وطاولة صغيرة، مثالية للضيوف من رجال الأعمال. مكيف، مطبخ، ميكروويف، فرن وكوبورد.',
    tagsEn: ['King Bed', 'Business Guest', 'Kitchenette'],
    tagsAr: ['سرير كينج', 'رجال الأعمال', 'مطبخ صغير'],
    image: img('3203_duset_hotel_suites__11_.webp'),
    gallery: [
      img('3203_402duset_hotel_suites__9_.webp'),
      img('3203_872duset_hotel_suites__10_.webp'),
      img('3203_158duset_hotel_suites__11_.webp'),
      img('3203_35duset_hotel_suites__12_.webp'),
      img('3203_105duset_hotel_suites__13_.webp'),
    ],
    rateSar: 395,
    position: 1,
    amenitySlugs: CORE_AMENITIES,
  },
  {
    id: 'one-bed-room-apartment',
    slug: 'one-bed-room-apartment',
    nameEn: 'One Bed Room Apartment',
    nameAr: 'شقة بغرفة نوم واحدة',
    taglineEn: 'Bedroom & living room',
    taglineAr: 'غرفة نوم وغرفة معيشة',
    descriptionEn:
      'Bed room apartment — bed room & living room, bath room, kitchen (fridge, stove, microwave, kettle, etc).',
    descriptionAr: 'شقة بغرفة نوم — غرفة نوم وصالة معيشة وحمّام ومطبخ (ثلاجة، فرن، ميكروويف، غلاية، إلخ).',
    tagsEn: ['Bedroom + Living Room', 'Kitchen', 'Family Friendly'],
    tagsAr: ['غرفة نوم + معيشة', 'مطبخ', 'مناسبة للعائلات'],
    image: img('3203_duset_hotel_suites__28_.webp'),
    gallery: [
      img('3203_168duset_hotel_suites__27_.webp'),
      img('3203_46duset_hotel_suites__28_.webp'),
      img('3203_108duset_hotel_suites__29_.webp'),
    ],
    rateSar: 475,
    position: 2,
    amenitySlugs: CORE_AMENITIES,
  },
  {
    // The site's slug for this room is spelled "excutive" — kept as is so URLs
    // already shared or indexed keep working. The id has no typo.
    id: 'executive-two-bed-room',
    slug: 'excutive-two-bed-room',
    nameEn: 'Executive Two Bed Room',
    nameAr: 'غرفة تنفيذية بسريرين',
    taglineEn: 'Master + twin bed rooms',
    taglineAr: 'غرفة رئيسية + غرفة سريرين',
    descriptionEn:
      'Two bed room — master room with king bed separate bathroom & twin bed room with bathroom and living room, equipped kitchen (stove, fridge, microwave, kettle, cutlery, etc).',
    descriptionAr:
      'غرفة بسريرين — غرفة رئيسية بسرير كينج وحمّام مستقل، وغرفة توأم بحمّام وغرفة معيشة، ومطبخ مجهز (فرن، ثلاجة، ميكروويف، غلاية، أدوات مائدة، إلخ).',
    tagsEn: ['King + Twin Beds', 'Two Bathrooms', 'Full Kitchen'],
    tagsAr: ['كينج + توأم', 'حمّامان', 'مطبخ كامل'],
    image: img('3203_duset_hotel_suites__23_.webp'),
    gallery: [
      img('3203_616duset_hotel_suites__22_.webp'),
      img('3203_138duset_hotel_suites__23_.webp'),
      img('3203_110duset_hotel_suites__24_.webp'),
      img('3203_671duset_hotel_suites__25_.webp'),
    ],
    rateSar: 640,
    position: 3,
    amenitySlugs: CORE_AMENITIES,
  },
  {
    id: 'deluxe-two-bed-room',
    slug: 'deluxe-two-bed-room',
    nameEn: 'Deluxe Two Bed Room',
    nameAr: 'غرفة ديلوكس بسريرين',
    taglineEn: 'Two rooms · panorama view',
    taglineAr: 'غرفتان · إطلالة بانورامية',
    descriptionEn:
      'Deluxe two bed room — two separate rooms, two bath rooms, kitchen, master room have king size bed and separate bathroom inside, panorama view.',
    descriptionAr:
      'غرفة ديلوكس بسريرين — غرفتان منفصلتان وحمّامان ومطبخ، الغرفة الرئيسية بسرير كينج وحمّام مستقل داخلي، إطلالة بانورامية.',
    tagsEn: ['Panorama View', 'Two Bathrooms', 'Family Suite'],
    tagsAr: ['إطلالة بانورامية', 'حمّامان', 'جناح عائلي'],
    image: img('3203_duset_hotel_suites__16_.webp'),
    gallery: [
      img('3203_33duset_hotel_suites__14_.webp'),
      img('3203_546duset_hotel_suites__15_.webp'),
      img('3203_654duset_hotel_suites__16_.webp'),
      img('3203_367duset_hotel_suites__17_.webp'),
      img('3203_395duset_hotel_suites__18_.webp'),
      img('3203_34duset_hotel_suites__19_.webp'),
      img('3203_119duset_hotel_suites__20_.webp'),
      img('3203_315duset_hotel_suites__21_.webp'),
    ],
    rateSar: 890,
    position: 4,
    amenitySlugs: CORE_AMENITIES,
  },
]

const attractions = [
  {
    slug: 'dumasaqqs',
    nameEn: 'Dumasaqqs',
    nameAr: 'الدرعية',
    image: img('3203_99duset_hotel_suites__47_.webp'),
    mapsUrl: null,
  },
  {
    slug: 'cenomiMall',
    nameEn: 'Cenomi Mall',
    nameAr: 'سينومي مول',
    image: img('459al_nakheel_mall.webp'),
    mapsUrl: 'https://maps.app.goo.gl/8fQgofZCATpnmw4u6',
  },
  {
    slug: 'alhammadiHospital',
    nameEn: 'Alhammadi Hospital',
    nameAr: 'مستشفى الحمادي',
    image: img('652duset_hotel_suites__2_.webp'),
    mapsUrl: 'https://maps.app.goo.gl/jS5Txhxgq2rdNFKq5',
  },
  {
    slug: 'manuelMarket',
    nameEn: 'Manuel Market',
    nameAr: 'سوق مانويل',
    image: img('439duset_hotel_suites__3_.webp'),
    mapsUrl: 'https://maps.app.goo.gl/z5D9UBCeAem4WAxf9',
  },
  {
    slug: 'riyadhExhibitionCentre',
    nameEn: 'Riyadh Exhibition Centre',
    nameAr: 'مركز الرياض الدولي للمعارض',
    image: img('160duset_hotel_suites__4_.webp'),
    mapsUrl: 'https://maps.app.goo.gl/zv9zBGvAEZnRqMmU6',
  },
  {
    slug: 'tamimmiMarket',
    nameEn: 'Tamimmi Market',
    nameAr: 'سوق التميمي',
    image: img('786tamimi_market.webp'),
    mapsUrl: 'https://maps.app.goo.gl/xqFE77yKuAAJ7PjZ9',
  },
  {
    slug: 'garanadaMall',
    nameEn: 'Garanada Mall',
    nameAr: 'غرناطة مول',
    image: img('908duset_hotel_suites__6_.webp'),
    mapsUrl: 'https://maps.app.goo.gl/escLvQEAEVRboj6D7',
  },
  {
    slug: 'panoramaMall',
    nameEn: 'Panorama Mall',
    nameAr: 'بانوراما مول',
    image: img('427duset_hotel_suites__7_.webp'),
    mapsUrl: 'https://maps.app.goo.gl/epJwSAJzGJrWHjAc6',
  },
  {
    slug: 'ministerOfEducation',
    nameEn: 'Minister of Education',
    nameAr: 'وزارة التعليم',
    image: img('189duset_hotel_suites__8_.webp'),
    mapsUrl: 'https://maps.app.goo.gl/LFPzgVgBB322dJ4PA',
  },
].map((attraction, index) => ({ ...attraction, position: index + 1 }))

const gallery = [
  {
    slug: 'interior-exterior',
    nameEn: 'Interior & Exterior',
    nameAr: 'من الداخل والخارج',
    images: [
      img('3203_695duset_hotel_suites__31_.webp'),
      img('3203_969duset_hotel_suites__32_.webp'),
      img('3203_544duset_hotel_suites__33_.webp'),
      img('3203_569duset_hotel_suites__34_.webp'),
      img('3203_513duset_hotel_suites__35_.webp'),
      img('3203_589duset_hotel_suites__36_.webp'),
      img('3203_207duset_hotel_suites__37_.webp'),
      img('3203_85duset_hotel_suites__38_.webp'),
      img('3203_642duset_hotel_suites__39_.webp'),
      img('3203_282duset_hotel_suites__42_.webp'),
    ],
  },
  {
    slug: 'deluxe-room',
    nameEn: 'Deluxe Room',
    nameAr: 'غرفة ديلوكس',
    images: [
      img('3203_280duset_hotel_suites__9_.webp'),
      img('3203_739duset_hotel_suites__10_.webp'),
      img('3203_581duset_hotel_suites__11_.webp'),
      img('3203_129duset_hotel_suites__12_.webp'),
      img('3203_415duset_hotel_suites__13_.webp'),
    ],
  },
  {
    slug: 'one-bed-room-apartment',
    nameEn: 'One Bed Room Apartment',
    nameAr: 'شقة بغرفة نوم واحدة',
    images: [
      img('3203_503duset_hotel_suites__27_.webp'),
      img('3203_924duset_hotel_suites__28_.webp'),
      img('3203_676duset_hotel_suites__29_.webp'),
    ],
  },
  {
    slug: 'executive-two-bed-room',
    nameEn: 'Executive Two Bed Room',
    nameAr: 'غرفة تنفيذية بسريرين',
    images: [
      img('3203_454duset_hotel_suites__22_.webp'),
      img('3203_8duset_hotel_suites__23_.webp'),
      img('3203_602duset_hotel_suites__24_.webp'),
      img('3203_181duset_hotel_suites__25_.webp'),
    ],
  },
  {
    slug: 'deluxe-two-bed-room',
    nameEn: 'Deluxe Two Bed Room',
    nameAr: 'غرفة ديلوكس بسريرين',
    images: [
      img('3203_391duset_hotel_suites__14_.webp'),
      img('3203_805duset_hotel_suites__15_.webp'),
      img('3203_272duset_hotel_suites__16_.webp'),
      img('3203_950duset_hotel_suites__17_.webp'),
      img('3203_492duset_hotel_suites__18_.webp'),
      img('3203_509duset_hotel_suites__19_.webp'),
      img('3203_34duset_hotel_suites__20_.webp'),
      img('3203_20duset_hotel_suites__21_.webp'),
    ],
  },
].map((category, index) => ({ ...category, position: index + 1 }))

async function seedAmenities(): Promise<Map<string, string>> {
  const ids = new Map<string, string>()

  for (const amenity of amenities) {
    const { slug, ...rest } = amenity
    const row = await prisma.amenity.upsert({
      where: { slug },
      update: rest,
      create: { slug, ...rest },
    })
    ids.set(slug, row.id)
  }

  return ids
}

async function seedRooms(amenityIds: Map<string, string>): Promise<void> {
  for (const room of rooms) {
    const { amenitySlugs, rateSar, ...data } = room
    const create = { ...data, pricePerNightMinor: rateSar * SAR }
    const row = await prisma.room.upsert({
      where: { id: room.id },
      update: create,
      create,
    })

    const linked: string[] = []
    for (const slug of amenitySlugs) {
      const amenityId = amenityIds.get(slug)
      if (!amenityId) throw new Error(`Seed order error: amenity "${slug}" was not seeded`)
      await prisma.roomAmenity.upsert({
        where: { roomId_amenityId: { roomId: row.id, amenityId } },
        update: {},
        create: { roomId: row.id, amenityId },
      })
      linked.push(amenityId)
    }

    await prisma.roomAmenity.deleteMany({
      where: { roomId: row.id, amenityId: { notIn: linked } },
    })
  }
}

async function seedAttractions(): Promise<void> {
  for (const attraction of attractions) {
    const { slug, ...rest } = attraction
    await prisma.attraction.upsert({
      where: { slug },
      update: rest,
      create: { slug, ...rest },
    })
  }
}

async function seedGallery(): Promise<void> {
  for (const category of gallery) {
    const { slug, images, ...rest } = category
    const row = await prisma.galleryCategory.upsert({
      where: { slug },
      update: rest,
      create: { slug, ...rest },
    })

    for (const [index, url] of images.entries()) {
      await prisma.galleryImage.upsert({
        where: { categoryId_url: { categoryId: row.id, url } },
        update: { position: index + 1 },
        create: { categoryId: row.id, url, position: index + 1 },
      })
    }

    await prisma.galleryImage.deleteMany({
      where: { categoryId: row.id, url: { notIn: images } },
    })
  }
}

async function main(): Promise<void> {
  const amenityIds = await seedAmenities()
  await seedRooms(amenityIds)
  await seedAttractions()
  await seedGallery()

  const [roomCount, amenityCount, attractionCount, categoryCount, imageCount] = await Promise.all([
    prisma.room.count(),
    prisma.amenity.count(),
    prisma.attraction.count(),
    prisma.galleryCategory.count(),
    prisma.galleryImage.count(),
  ])

  console.log(
    `Seed complete: ${roomCount} rooms, ${amenityCount} amenities, ` +
      `${attractionCount} attractions, ${categoryCount} gallery categories, ${imageCount} gallery images.`,
  )
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error)
    process.exitCode = 1
  })
  .finally(() => {
    void prisma.$disconnect()
  })
