import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { RoomsListComponent } from './rooms-list.component';

describe('RoomsListComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RoomsListComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function text(element: HTMLElement): string {
    return (element.textContent ?? '').replace(/\s+/g, ' ');
  }

  it('shows a loading state before the API answers', () => {
    const fixture = TestBed.createComponent(RoomsListComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.status()).toBe('loading');
    http.expectOne('/api/rooms');
  });

  it('renders one card per room once the API answers', () => {
    const fixture = TestBed.createComponent(RoomsListComponent);
    fixture.detectChanges();

    http.expectOne('/api/rooms').flush({
      rooms: [
        {
          id: 'a',
          slug: 'room-a',
          image: '/images/a.webp',
          gallery: [],
          nameEn: 'Room A',
          nameAr: 'غرفة أ',
          taglineEn: 'First',
          taglineAr: 'أول',
          descriptionEn: 'Room A description',
          descriptionAr: 'وصف',
          tagsEn: ['Tag'],
          tagsAr: ['وسم'],
          pricePerNightMinor: 39500,
          currency: 'SAR',
          position: 1,
          amenities: [],
        },
      ],
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.status()).toBe('ready');
    expect(text(fixture.nativeElement)).toContain('Room A');
    expect(text(fixture.nativeElement)).toContain('395 SAR');
  });

  it('shows the empty state when the API returns no rooms', () => {
    const fixture = TestBed.createComponent(RoomsListComponent);
    fixture.detectChanges();

    http.expectOne('/api/rooms').flush({ rooms: [] });
    fixture.detectChanges();

    expect(fixture.componentInstance.status()).toBe('ready');
    expect(text(fixture.nativeElement)).toContain('The API returned no rooms yet.');
  });

  it('shows an error state with a retry when the API fails', () => {
    const fixture = TestBed.createComponent(RoomsListComponent);
    fixture.detectChanges();

    http.expectOne('/api/rooms').flush({ message: 'down' }, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();

    expect(fixture.componentInstance.status()).toBe('error');
    expect(text(fixture.nativeElement)).toContain('We couldn’t load the rooms');
    expect(text(fixture.nativeElement)).toContain('The API answered with HTTP 503');
  });
});
