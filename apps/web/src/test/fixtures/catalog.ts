/**
 * Catalog fixtures: the payload the API serves, captured from GET /api/rooms,
 * /api/amenities, /api/attractions and GET /api/gallery.
 *
 * The content tests use them to check the site's static assets and i18n without
 * a running API, and they are the exact shape the components receive.
 */
import type { Amenity, Attraction, GalleryCategory, RoomCatalogItem } from '@duset/shared'

/** The four room types, with their content and included amenities. */
export const roomsFixture: RoomCatalogItem[] = [
  {
    "id": "deluxe-room",
    "slug": "deluxe-room",
    "nameEn": "Deluxe Room",
    "nameAr": "غرفة ديلوكس",
    "taglineEn": "King bed · business ready",
    "taglineAr": "سرير كينج · مثالية لرجال الأعمال",
    "descriptionEn": "Deluxe room, king size bed, 1 bathroom and 2 seats and small table — it is for business guest. A/C, Kitchen, microwave, stove, cupboard.",
    "descriptionAr": "غرفة ديلوكس — سرير كينج، حمّام واحد ومقعدان وطاولة صغيرة، مثالية للضيوف من رجال الأعمال. مكيف، مطبخ، ميكروويف، فرن وكوبورد.",
    "tagsEn": [
      "King Bed",
      "Business Guest",
      "Kitchenette"
    ],
    "tagsAr": [
      "سرير كينج",
      "رجال الأعمال",
      "مطبخ صغير"
    ],
    "image": "/images/uploads/538/3203_duset_hotel_suites__11_.webp",
    "gallery": [
      "/images/uploads/538/3203_402duset_hotel_suites__9_.webp",
      "/images/uploads/538/3203_872duset_hotel_suites__10_.webp",
      "/images/uploads/538/3203_158duset_hotel_suites__11_.webp",
      "/images/uploads/538/3203_35duset_hotel_suites__12_.webp",
      "/images/uploads/538/3203_105duset_hotel_suites__13_.webp"
    ],
    "pricePerNightMinor": 39500,
    "currency": "SAR",
    "position": 1,
    "amenities": [
      {
        "slug": "freeWifi",
        "nameEn": "Free Wifi",
        "nameAr": "واي فاي مجاني",
        "icon": "/images/uploads/amenities-icons/Free-Wifi.webp",
        "isCore": true,
        "position": 1
      },
      {
        "slug": "roomService",
        "nameEn": "Room Service",
        "nameAr": "خدمة الغرف",
        "icon": "/images/uploads/amenities-icons/Room-Service.webp",
        "isCore": true,
        "position": 2
      },
      {
        "slug": "dailyHousekeeping",
        "nameEn": "Daily Housekeeping",
        "nameAr": "تنظيف يومي للغرف",
        "icon": "/images/uploads/amenities-icons/Daily-Housekeeping.webp",
        "isCore": true,
        "position": 3
      },
      {
        "slug": "freeParking",
        "nameEn": "Free Parking",
        "nameAr": "مواقف مجانية",
        "icon": "/images/uploads/amenities-icons/Free-Parking.webp",
        "isCore": true,
        "position": 4
      },
      {
        "slug": "cableTv",
        "nameEn": "Cable TV",
        "nameAr": "تلفزيون كابل",
        "icon": "/images/uploads/amenities-icons/Cable-TV.webp",
        "isCore": true,
        "position": 5
      },
      {
        "slug": "airConditioner",
        "nameEn": "Air Conditioner",
        "nameAr": "تكييف هواء",
        "icon": "/images/uploads/amenities-icons/Air-Conditioner.webp",
        "isCore": true,
        "position": 7
      },
      {
        "slug": "refrigerator",
        "nameEn": "Refrigerator",
        "nameAr": "ثلاجة",
        "icon": "/images/uploads/amenities-icons/Refrigerator.webp",
        "isCore": true,
        "position": 11
      },
      {
        "slug": "coffeeMachine",
        "nameEn": "Coffee Machine",
        "nameAr": "آلة قهوة",
        "icon": "/images/uploads/amenities-icons/Coffee-Machine.webp",
        "isCore": true,
        "position": 20
      }
    ]
  },
  {
    "id": "one-bed-room-apartment",
    "slug": "one-bed-room-apartment",
    "nameEn": "One Bed Room Apartment",
    "nameAr": "شقة بغرفة نوم واحدة",
    "taglineEn": "Bedroom & living room",
    "taglineAr": "غرفة نوم وغرفة معيشة",
    "descriptionEn": "Bed room apartment — bed room & living room, bath room, kitchen (fridge, stove, microwave, kettle, etc).",
    "descriptionAr": "شقة بغرفة نوم — غرفة نوم وصالة معيشة وحمّام ومطبخ (ثلاجة، فرن، ميكروويف، غلاية، إلخ).",
    "tagsEn": [
      "Bedroom + Living Room",
      "Kitchen",
      "Family Friendly"
    ],
    "tagsAr": [
      "غرفة نوم + معيشة",
      "مطبخ",
      "مناسبة للعائلات"
    ],
    "image": "/images/uploads/538/3203_duset_hotel_suites__28_.webp",
    "gallery": [
      "/images/uploads/538/3203_168duset_hotel_suites__27_.webp",
      "/images/uploads/538/3203_46duset_hotel_suites__28_.webp",
      "/images/uploads/538/3203_108duset_hotel_suites__29_.webp"
    ],
    "pricePerNightMinor": 47500,
    "currency": "SAR",
    "position": 2,
    "amenities": [
      {
        "slug": "freeWifi",
        "nameEn": "Free Wifi",
        "nameAr": "واي فاي مجاني",
        "icon": "/images/uploads/amenities-icons/Free-Wifi.webp",
        "isCore": true,
        "position": 1
      },
      {
        "slug": "roomService",
        "nameEn": "Room Service",
        "nameAr": "خدمة الغرف",
        "icon": "/images/uploads/amenities-icons/Room-Service.webp",
        "isCore": true,
        "position": 2
      },
      {
        "slug": "dailyHousekeeping",
        "nameEn": "Daily Housekeeping",
        "nameAr": "تنظيف يومي للغرف",
        "icon": "/images/uploads/amenities-icons/Daily-Housekeeping.webp",
        "isCore": true,
        "position": 3
      },
      {
        "slug": "freeParking",
        "nameEn": "Free Parking",
        "nameAr": "مواقف مجانية",
        "icon": "/images/uploads/amenities-icons/Free-Parking.webp",
        "isCore": true,
        "position": 4
      },
      {
        "slug": "cableTv",
        "nameEn": "Cable TV",
        "nameAr": "تلفزيون كابل",
        "icon": "/images/uploads/amenities-icons/Cable-TV.webp",
        "isCore": true,
        "position": 5
      },
      {
        "slug": "airConditioner",
        "nameEn": "Air Conditioner",
        "nameAr": "تكييف هواء",
        "icon": "/images/uploads/amenities-icons/Air-Conditioner.webp",
        "isCore": true,
        "position": 7
      },
      {
        "slug": "refrigerator",
        "nameEn": "Refrigerator",
        "nameAr": "ثلاجة",
        "icon": "/images/uploads/amenities-icons/Refrigerator.webp",
        "isCore": true,
        "position": 11
      },
      {
        "slug": "coffeeMachine",
        "nameEn": "Coffee Machine",
        "nameAr": "آلة قهوة",
        "icon": "/images/uploads/amenities-icons/Coffee-Machine.webp",
        "isCore": true,
        "position": 20
      }
    ]
  },
  {
    "id": "executive-two-bed-room",
    "slug": "excutive-two-bed-room",
    "nameEn": "Executive Two Bed Room",
    "nameAr": "غرفة تنفيذية بسريرين",
    "taglineEn": "Master + twin bed rooms",
    "taglineAr": "غرفة رئيسية + غرفة سريرين",
    "descriptionEn": "Two bed room — master room with king bed separate bathroom & twin bed room with bathroom and living room, equipped kitchen (stove, fridge, microwave, kettle, cutlery, etc).",
    "descriptionAr": "غرفة بسريرين — غرفة رئيسية بسرير كينج وحمّام مستقل، وغرفة توأم بحمّام وغرفة معيشة، ومطبخ مجهز (فرن، ثلاجة، ميكروويف، غلاية، أدوات مائدة، إلخ).",
    "tagsEn": [
      "King + Twin Beds",
      "Two Bathrooms",
      "Full Kitchen"
    ],
    "tagsAr": [
      "كينج + توأم",
      "حمّامان",
      "مطبخ كامل"
    ],
    "image": "/images/uploads/538/3203_duset_hotel_suites__23_.webp",
    "gallery": [
      "/images/uploads/538/3203_616duset_hotel_suites__22_.webp",
      "/images/uploads/538/3203_138duset_hotel_suites__23_.webp",
      "/images/uploads/538/3203_110duset_hotel_suites__24_.webp",
      "/images/uploads/538/3203_671duset_hotel_suites__25_.webp"
    ],
    "pricePerNightMinor": 64000,
    "currency": "SAR",
    "position": 3,
    "amenities": [
      {
        "slug": "freeWifi",
        "nameEn": "Free Wifi",
        "nameAr": "واي فاي مجاني",
        "icon": "/images/uploads/amenities-icons/Free-Wifi.webp",
        "isCore": true,
        "position": 1
      },
      {
        "slug": "roomService",
        "nameEn": "Room Service",
        "nameAr": "خدمة الغرف",
        "icon": "/images/uploads/amenities-icons/Room-Service.webp",
        "isCore": true,
        "position": 2
      },
      {
        "slug": "dailyHousekeeping",
        "nameEn": "Daily Housekeeping",
        "nameAr": "تنظيف يومي للغرف",
        "icon": "/images/uploads/amenities-icons/Daily-Housekeeping.webp",
        "isCore": true,
        "position": 3
      },
      {
        "slug": "freeParking",
        "nameEn": "Free Parking",
        "nameAr": "مواقف مجانية",
        "icon": "/images/uploads/amenities-icons/Free-Parking.webp",
        "isCore": true,
        "position": 4
      },
      {
        "slug": "cableTv",
        "nameEn": "Cable TV",
        "nameAr": "تلفزيون كابل",
        "icon": "/images/uploads/amenities-icons/Cable-TV.webp",
        "isCore": true,
        "position": 5
      },
      {
        "slug": "airConditioner",
        "nameEn": "Air Conditioner",
        "nameAr": "تكييف هواء",
        "icon": "/images/uploads/amenities-icons/Air-Conditioner.webp",
        "isCore": true,
        "position": 7
      },
      {
        "slug": "refrigerator",
        "nameEn": "Refrigerator",
        "nameAr": "ثلاجة",
        "icon": "/images/uploads/amenities-icons/Refrigerator.webp",
        "isCore": true,
        "position": 11
      },
      {
        "slug": "coffeeMachine",
        "nameEn": "Coffee Machine",
        "nameAr": "آلة قهوة",
        "icon": "/images/uploads/amenities-icons/Coffee-Machine.webp",
        "isCore": true,
        "position": 20
      }
    ]
  },
  {
    "id": "deluxe-two-bed-room",
    "slug": "deluxe-two-bed-room",
    "nameEn": "Deluxe Two Bed Room",
    "nameAr": "غرفة ديلوكس بسريرين",
    "taglineEn": "Two rooms · panorama view",
    "taglineAr": "غرفتان · إطلالة بانورامية",
    "descriptionEn": "Deluxe two bed room — two separate rooms, two bath rooms, kitchen, master room have king size bed and separate bathroom inside, panorama view.",
    "descriptionAr": "غرفة ديلوكس بسريرين — غرفتان منفصلتان وحمّامان ومطبخ، الغرفة الرئيسية بسرير كينج وحمّام مستقل داخلي، إطلالة بانورامية.",
    "tagsEn": [
      "Panorama View",
      "Two Bathrooms",
      "Family Suite"
    ],
    "tagsAr": [
      "إطلالة بانورامية",
      "حمّامان",
      "جناح عائلي"
    ],
    "image": "/images/uploads/538/3203_duset_hotel_suites__16_.webp",
    "gallery": [
      "/images/uploads/538/3203_33duset_hotel_suites__14_.webp",
      "/images/uploads/538/3203_546duset_hotel_suites__15_.webp",
      "/images/uploads/538/3203_654duset_hotel_suites__16_.webp",
      "/images/uploads/538/3203_367duset_hotel_suites__17_.webp",
      "/images/uploads/538/3203_395duset_hotel_suites__18_.webp",
      "/images/uploads/538/3203_34duset_hotel_suites__19_.webp",
      "/images/uploads/538/3203_119duset_hotel_suites__20_.webp",
      "/images/uploads/538/3203_315duset_hotel_suites__21_.webp"
    ],
    "pricePerNightMinor": 89000,
    "currency": "SAR",
    "position": 4,
    "amenities": [
      {
        "slug": "freeWifi",
        "nameEn": "Free Wifi",
        "nameAr": "واي فاي مجاني",
        "icon": "/images/uploads/amenities-icons/Free-Wifi.webp",
        "isCore": true,
        "position": 1
      },
      {
        "slug": "roomService",
        "nameEn": "Room Service",
        "nameAr": "خدمة الغرف",
        "icon": "/images/uploads/amenities-icons/Room-Service.webp",
        "isCore": true,
        "position": 2
      },
      {
        "slug": "dailyHousekeeping",
        "nameEn": "Daily Housekeeping",
        "nameAr": "تنظيف يومي للغرف",
        "icon": "/images/uploads/amenities-icons/Daily-Housekeeping.webp",
        "isCore": true,
        "position": 3
      },
      {
        "slug": "freeParking",
        "nameEn": "Free Parking",
        "nameAr": "مواقف مجانية",
        "icon": "/images/uploads/amenities-icons/Free-Parking.webp",
        "isCore": true,
        "position": 4
      },
      {
        "slug": "cableTv",
        "nameEn": "Cable TV",
        "nameAr": "تلفزيون كابل",
        "icon": "/images/uploads/amenities-icons/Cable-TV.webp",
        "isCore": true,
        "position": 5
      },
      {
        "slug": "airConditioner",
        "nameEn": "Air Conditioner",
        "nameAr": "تكييف هواء",
        "icon": "/images/uploads/amenities-icons/Air-Conditioner.webp",
        "isCore": true,
        "position": 7
      },
      {
        "slug": "refrigerator",
        "nameEn": "Refrigerator",
        "nameAr": "ثلاجة",
        "icon": "/images/uploads/amenities-icons/Refrigerator.webp",
        "isCore": true,
        "position": 11
      },
      {
        "slug": "coffeeMachine",
        "nameEn": "Coffee Machine",
        "nameAr": "آلة قهوة",
        "icon": "/images/uploads/amenities-icons/Coffee-Machine.webp",
        "isCore": true,
        "position": 20
      }
    ]
  }
]

/** All amenities; isCore marks the "every room includes" set. */
export const amenitiesFixture: Amenity[] = [
  {
    "slug": "freeWifi",
    "nameEn": "Free Wifi",
    "nameAr": "واي فاي مجاني",
    "icon": "/images/uploads/amenities-icons/Free-Wifi.webp",
    "isCore": true,
    "position": 1
  },
  {
    "slug": "roomService",
    "nameEn": "Room Service",
    "nameAr": "خدمة الغرف",
    "icon": "/images/uploads/amenities-icons/Room-Service.webp",
    "isCore": true,
    "position": 2
  },
  {
    "slug": "dailyHousekeeping",
    "nameEn": "Daily Housekeeping",
    "nameAr": "تنظيف يومي للغرف",
    "icon": "/images/uploads/amenities-icons/Daily-Housekeeping.webp",
    "isCore": true,
    "position": 3
  },
  {
    "slug": "freeParking",
    "nameEn": "Free Parking",
    "nameAr": "مواقف مجانية",
    "icon": "/images/uploads/amenities-icons/Free-Parking.webp",
    "isCore": true,
    "position": 4
  },
  {
    "slug": "cableTv",
    "nameEn": "Cable TV",
    "nameAr": "تلفزيون كابل",
    "icon": "/images/uploads/amenities-icons/Cable-TV.webp",
    "isCore": true,
    "position": 5
  },
  {
    "slug": "bathroom",
    "nameEn": "Bathroom",
    "nameAr": "حمّام",
    "icon": "/images/uploads/amenities-icons/Bathroom.webp",
    "isCore": false,
    "position": 6
  },
  {
    "slug": "airConditioner",
    "nameEn": "Air Conditioner",
    "nameAr": "تكييف هواء",
    "icon": "/images/uploads/amenities-icons/Air-Conditioner.webp",
    "isCore": true,
    "position": 7
  },
  {
    "slug": "welcomeDrinks",
    "nameEn": "Welcome Drinks",
    "nameAr": "مشروبات ترحيبية",
    "icon": "/images/uploads/amenities-icons/Welcome-Drinks.webp",
    "isCore": false,
    "position": 8
  },
  {
    "slug": "shower",
    "nameEn": "Shower",
    "nameAr": "دش",
    "icon": "/images/uploads/amenities-icons/Shower.webp",
    "isCore": false,
    "position": 9
  },
  {
    "slug": "laundry",
    "nameEn": "Laundry",
    "nameAr": "غسيل الملابس",
    "icon": "/images/uploads/amenities-icons/Laundry.webp",
    "isCore": false,
    "position": 10
  },
  {
    "slug": "refrigerator",
    "nameEn": "Refrigerator",
    "nameAr": "ثلاجة",
    "icon": "/images/uploads/amenities-icons/Refrigerator.webp",
    "isCore": true,
    "position": 11
  },
  {
    "slug": "microwave",
    "nameEn": "Microwave",
    "nameAr": "ميكروويف",
    "icon": "/images/uploads/amenities-icons/Microwave.webp",
    "isCore": false,
    "position": 12
  },
  {
    "slug": "swimmingPool",
    "nameEn": "Swimming Pool",
    "nameAr": "مسبح",
    "icon": "/images/uploads/amenities-icons/Swimming-pool.webp",
    "isCore": false,
    "position": 13
  },
  {
    "slug": "restaurant",
    "nameEn": "Restaurant",
    "nameAr": "مطعم",
    "icon": "/images/uploads/amenities-icons/Restaurant.webp",
    "isCore": false,
    "position": 14
  },
  {
    "slug": "beds",
    "nameEn": "Beds",
    "nameAr": "أسرّة",
    "icon": "/images/uploads/amenities-icons/Beds.webp",
    "isCore": false,
    "position": 15
  },
  {
    "slug": "kingSizedBeds",
    "nameEn": "King Sized Beds",
    "nameAr": "أسرّة كينج",
    "icon": "/images/uploads/amenities-icons/King-Sized-Beds.webp",
    "isCore": false,
    "position": 16
  },
  {
    "slug": "iron",
    "nameEn": "Iron",
    "nameAr": "مكواة",
    "icon": "/images/uploads/amenities-icons/Iron.webp",
    "isCore": false,
    "position": 17
  },
  {
    "slug": "guestLaundry",
    "nameEn": "On Site Guest Laundry",
    "nameAr": "مغسلة ضيوف داخل الفندق",
    "icon": "/images/uploads/amenities-icons/On-Site-Guest-Laundry.webp",
    "isCore": false,
    "position": 18
  },
  {
    "slug": "coffeeTea",
    "nameEn": "In-Room Coffee and Tea",
    "nameAr": "قهوة وشاي داخل الغرفة",
    "icon": "/images/uploads/amenities-icons/In-Room-Coffee-and-Tea.webp",
    "isCore": false,
    "position": 19
  },
  {
    "slug": "coffeeMachine",
    "nameEn": "Coffee Machine",
    "nameAr": "آلة قهوة",
    "icon": "/images/uploads/amenities-icons/Coffee-Machine.webp",
    "isCore": true,
    "position": 20
  }
]

/** Nearby places shown on the attractions page. */
export const attractionsFixture: Attraction[] = [
  {
    "slug": "dumasaqqs",
    "nameEn": "Dumasaqqs",
    "nameAr": "الدرعية",
    "image": "/images/uploads/538/3203_99duset_hotel_suites__47_.webp",
    "mapsUrl": null,
    "distanceEn": null,
    "distanceAr": null,
    "position": 1
  },
  {
    "slug": "cenomiMall",
    "nameEn": "Cenomi Mall",
    "nameAr": "سينومي مول",
    "image": "/images/uploads/538/459al_nakheel_mall.webp",
    "mapsUrl": "https://maps.app.goo.gl/8fQgofZCATpnmw4u6",
    "distanceEn": null,
    "distanceAr": null,
    "position": 2
  },
  {
    "slug": "alhammadiHospital",
    "nameEn": "Alhammadi Hospital",
    "nameAr": "مستشفى الحمادي",
    "image": "/images/uploads/538/652duset_hotel_suites__2_.webp",
    "mapsUrl": "https://maps.app.goo.gl/jS5Txhxgq2rdNFKq5",
    "distanceEn": null,
    "distanceAr": null,
    "position": 3
  },
  {
    "slug": "manuelMarket",
    "nameEn": "Manuel Market",
    "nameAr": "سوق مانويل",
    "image": "/images/uploads/538/439duset_hotel_suites__3_.webp",
    "mapsUrl": "https://maps.app.goo.gl/z5D9UBCeAem4WAxf9",
    "distanceEn": null,
    "distanceAr": null,
    "position": 4
  },
  {
    "slug": "riyadhExhibitionCentre",
    "nameEn": "Riyadh Exhibition Centre",
    "nameAr": "مركز الرياض الدولي للمعارض",
    "image": "/images/uploads/538/160duset_hotel_suites__4_.webp",
    "mapsUrl": "https://maps.app.goo.gl/zv9zBGvAEZnRqMmU6",
    "distanceEn": null,
    "distanceAr": null,
    "position": 5
  },
  {
    "slug": "tamimmiMarket",
    "nameEn": "Tamimmi Market",
    "nameAr": "سوق التميمي",
    "image": "/images/uploads/538/786tamimi_market.webp",
    "mapsUrl": "https://maps.app.goo.gl/xqFE77yKuAAJ7PjZ9",
    "distanceEn": null,
    "distanceAr": null,
    "position": 6
  },
  {
    "slug": "garanadaMall",
    "nameEn": "Garanada Mall",
    "nameAr": "غرناطة مول",
    "image": "/images/uploads/538/908duset_hotel_suites__6_.webp",
    "mapsUrl": "https://maps.app.goo.gl/escLvQEAEVRboj6D7",
    "distanceEn": null,
    "distanceAr": null,
    "position": 7
  },
  {
    "slug": "panoramaMall",
    "nameEn": "Panorama Mall",
    "nameAr": "بانوراما مول",
    "image": "/images/uploads/538/427duset_hotel_suites__7_.webp",
    "mapsUrl": "https://maps.app.goo.gl/epJwSAJzGJrWHjAc6",
    "distanceEn": null,
    "distanceAr": null,
    "position": 8
  },
  {
    "slug": "ministerOfEducation",
    "nameEn": "Minister of Education",
    "nameAr": "وزارة التعليم",
    "image": "/images/uploads/538/189duset_hotel_suites__8_.webp",
    "mapsUrl": "https://maps.app.goo.gl/LFPzgVgBB322dJ4PA",
    "distanceEn": null,
    "distanceAr": null,
    "position": 9
  }
]

/** Gallery sections and their images. */
export const galleryFixture: GalleryCategory[] = [
  {
    "slug": "interior-exterior",
    "nameEn": "Interior & Exterior",
    "nameAr": "من الداخل والخارج",
    "position": 1,
    "images": [
      {
        "url": "/images/uploads/538/3203_695duset_hotel_suites__31_.webp",
        "position": 1
      },
      {
        "url": "/images/uploads/538/3203_969duset_hotel_suites__32_.webp",
        "position": 2
      },
      {
        "url": "/images/uploads/538/3203_544duset_hotel_suites__33_.webp",
        "position": 3
      },
      {
        "url": "/images/uploads/538/3203_569duset_hotel_suites__34_.webp",
        "position": 4
      },
      {
        "url": "/images/uploads/538/3203_513duset_hotel_suites__35_.webp",
        "position": 5
      },
      {
        "url": "/images/uploads/538/3203_589duset_hotel_suites__36_.webp",
        "position": 6
      },
      {
        "url": "/images/uploads/538/3203_207duset_hotel_suites__37_.webp",
        "position": 7
      },
      {
        "url": "/images/uploads/538/3203_85duset_hotel_suites__38_.webp",
        "position": 8
      },
      {
        "url": "/images/uploads/538/3203_642duset_hotel_suites__39_.webp",
        "position": 9
      },
      {
        "url": "/images/uploads/538/3203_282duset_hotel_suites__42_.webp",
        "position": 10
      }
    ]
  },
  {
    "slug": "deluxe-room",
    "nameEn": "Deluxe Room",
    "nameAr": "غرفة ديلوكس",
    "position": 2,
    "images": [
      {
        "url": "/images/uploads/538/3203_280duset_hotel_suites__9_.webp",
        "position": 1
      },
      {
        "url": "/images/uploads/538/3203_739duset_hotel_suites__10_.webp",
        "position": 2
      },
      {
        "url": "/images/uploads/538/3203_581duset_hotel_suites__11_.webp",
        "position": 3
      },
      {
        "url": "/images/uploads/538/3203_129duset_hotel_suites__12_.webp",
        "position": 4
      },
      {
        "url": "/images/uploads/538/3203_415duset_hotel_suites__13_.webp",
        "position": 5
      }
    ]
  },
  {
    "slug": "one-bed-room-apartment",
    "nameEn": "One Bed Room Apartment",
    "nameAr": "شقة بغرفة نوم واحدة",
    "position": 3,
    "images": [
      {
        "url": "/images/uploads/538/3203_503duset_hotel_suites__27_.webp",
        "position": 1
      },
      {
        "url": "/images/uploads/538/3203_924duset_hotel_suites__28_.webp",
        "position": 2
      },
      {
        "url": "/images/uploads/538/3203_676duset_hotel_suites__29_.webp",
        "position": 3
      }
    ]
  },
  {
    "slug": "executive-two-bed-room",
    "nameEn": "Executive Two Bed Room",
    "nameAr": "غرفة تنفيذية بسريرين",
    "position": 4,
    "images": [
      {
        "url": "/images/uploads/538/3203_454duset_hotel_suites__22_.webp",
        "position": 1
      },
      {
        "url": "/images/uploads/538/3203_8duset_hotel_suites__23_.webp",
        "position": 2
      },
      {
        "url": "/images/uploads/538/3203_602duset_hotel_suites__24_.webp",
        "position": 3
      },
      {
        "url": "/images/uploads/538/3203_181duset_hotel_suites__25_.webp",
        "position": 4
      }
    ]
  },
  {
    "slug": "deluxe-two-bed-room",
    "nameEn": "Deluxe Two Bed Room",
    "nameAr": "غرفة ديلوكس بسريرين",
    "position": 5,
    "images": [
      {
        "url": "/images/uploads/538/3203_391duset_hotel_suites__14_.webp",
        "position": 1
      },
      {
        "url": "/images/uploads/538/3203_805duset_hotel_suites__15_.webp",
        "position": 2
      },
      {
        "url": "/images/uploads/538/3203_272duset_hotel_suites__16_.webp",
        "position": 3
      },
      {
        "url": "/images/uploads/538/3203_950duset_hotel_suites__17_.webp",
        "position": 4
      },
      {
        "url": "/images/uploads/538/3203_492duset_hotel_suites__18_.webp",
        "position": 5
      },
      {
        "url": "/images/uploads/538/3203_509duset_hotel_suites__19_.webp",
        "position": 6
      },
      {
        "url": "/images/uploads/538/3203_34duset_hotel_suites__20_.webp",
        "position": 7
      },
      {
        "url": "/images/uploads/538/3203_20duset_hotel_suites__21_.webp",
        "position": 8
      }
    ]
  }
]
