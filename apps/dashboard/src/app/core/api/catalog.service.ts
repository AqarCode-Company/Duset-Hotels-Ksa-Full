import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import type {
  Amenity,
  Attraction,
  GalleryCategory,
  GetRoomResponse,
  ListAmenitiesResponse,
  ListAttractionsResponse,
  ListGalleryResponse,
  ListRoomsResponse,
  RoomCatalogItem,
} from '@duset/shared';
import { environment } from '../../../environments/environment';

/**
 * The API the dashboard reads. Endpoints and payloads are the shared contracts
 * from `@duset/shared`, so the web app and the dashboard cannot drift apart.
 */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  rooms(): Observable<RoomCatalogItem[]> {
    return this.http.get<ListRoomsResponse>(`${this.base}/rooms`).pipe(map((response) => response.rooms));
  }

  room(slug: string): Observable<RoomCatalogItem> {
    return this.http
      .get<GetRoomResponse>(`${this.base}/rooms/${encodeURIComponent(slug)}`)
      .pipe(map((response) => response.room));
  }

  amenities(): Observable<Amenity[]> {
    return this.http
      .get<ListAmenitiesResponse>(`${this.base}/amenities`)
      .pipe(map((response) => response.amenities));
  }

  attractions(): Observable<Attraction[]> {
    return this.http
      .get<ListAttractionsResponse>(`${this.base}/attractions`)
      .pipe(map((response) => response.attractions));
  }

  gallery(): Observable<GalleryCategory[]> {
    return this.http
      .get<ListGalleryResponse>(`${this.base}/gallery`)
      .pipe(map((response) => response.categories));
  }
}
