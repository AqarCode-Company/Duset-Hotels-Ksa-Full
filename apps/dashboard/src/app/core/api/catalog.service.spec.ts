import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { RoomCatalogItem } from '@duset/shared';
import { CatalogService } from './catalog.service';

const room: RoomCatalogItem = {
  id: 'executive-two-bed-room',
  slug: 'excutive-two-bed-room',
  image: '/images/rooms/executive.webp',
  gallery: ['/images/rooms/executive.webp'],
  nameEn: 'Executive Two Bed Room',
  nameAr: 'غرفة تنفيذية بسريرين',
  taglineEn: 'Space to spread out',
  taglineAr: 'مساحة أوسع',
  descriptionEn: 'A generous room.',
  descriptionAr: 'غرفة واسعة.',
  tagsEn: ['Two beds'],
  tagsAr: ['سريران'],
  pricePerNightMinor: 47500,
  currency: 'SAR',
  position: 1,
  amenities: [],
};

describe('CatalogService', () => {
  let service: CatalogService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CatalogService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('reads the room list from GET /api/rooms', () => {
    let rooms: RoomCatalogItem[] | undefined;
    service.rooms().subscribe((value) => (rooms = value));

    const request = http.expectOne('/api/rooms');
    expect(request.request.method).toBe('GET');
    request.flush({ rooms: [room] });

    expect(rooms?.length).toBe(1);
    expect(rooms?.[0]?.slug).toBe('excutive-two-bed-room');
  });

  it('reads one room by slug and encodes it', () => {
    let value: RoomCatalogItem | undefined;
    service.room('excutive two').subscribe((room) => (value = room));

    const request = http.expectOne('/api/rooms/excutive%20two');
    request.flush({ room });

    expect(value?.nameEn).toBe('Executive Two Bed Room');
  });

  it('surfaces the API error to the caller', () => {
    let status: number | undefined;
    service.rooms().subscribe({ error: (error) => (status = error.status) });

    http.expectOne('/api/rooms').flush({ message: 'boom' }, { status: 500, statusText: 'Server Error' });

    expect(status).toBe(500);
  });
});
