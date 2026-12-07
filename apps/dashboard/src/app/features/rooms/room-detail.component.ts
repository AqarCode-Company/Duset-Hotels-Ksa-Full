import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import type { RoomCatalogItem } from '@duset/shared';
import { CatalogService } from '../../core/api/catalog.service';
import { describeError } from '../../core/api/describe-error';
import { assetUrl } from '../../core/config/asset-url';

type Status = 'loading' | 'ready' | 'error' | 'not-found';

/**
 * One room, read from GET /api/rooms/:slug. Everything on the page is content
 * the API serves: no invented capacity, size or distance numbers.
 */
@Component({
  selector: 'app-room-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="animate-in space-y-6">
      <nav class="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
        <a routerLink="/rooms" class="hover:text-[var(--brand)]">Rooms</a>
        <i class="pi pi-angle-right text-[9px]"></i>
        <span class="font-semibold text-[var(--ink)]">{{ room()?.nameEn ?? 'Room' }}</span>
      </nav>

      @if (status() === 'loading') {
        <div class="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div class="dashboard-card xl:col-span-2">
            <div class="h-72 animate-pulse rounded-xl bg-[var(--surface-muted)]"></div>
            <div class="mt-4 h-5 w-1/2 animate-pulse rounded bg-[var(--surface-muted)]"></div>
            <div class="mt-2 h-3 w-3/4 animate-pulse rounded bg-[var(--surface-muted)]"></div>
          </div>
          <div class="dashboard-card">
            <div class="h-40 animate-pulse rounded-xl bg-[var(--surface-muted)]"></div>
          </div>
        </div>
      } @else if (status() === 'not-found') {
        <section class="surface-card p-10 text-center">
          <i class="pi pi-search text-2xl text-[var(--ink-muted)]"></i>
          <h1 class="mt-3 font-display text-lg font-bold text-[var(--ink)]">Room not found</h1>
          <p class="mt-1 text-sm text-[var(--ink-muted)]">The API has no room with the slug “{{ slug }}”.</p>
          <a routerLink="/rooms" class="btn-primary mt-5">Back to rooms</a>
        </section>
      } @else if (status() === 'error') {
        <section class="surface-card p-10 text-center" role="alert">
          <i class="pi pi-exclamation-triangle text-2xl text-[var(--brand-dark)]"></i>
          <h1 class="mt-3 font-display text-lg font-bold text-[var(--ink)]">We couldn’t load this room</h1>
          <p class="mt-1 text-sm text-[var(--ink-muted)]">{{ error() }}</p>
          <div class="mt-5 flex justify-center gap-2">
            <button type="button" class="btn-primary" (click)="load()">Try again</button>
            <a routerLink="/rooms" class="btn-secondary">Back to rooms</a>
          </div>
        </section>
      } @else if (status() === 'ready') {
        @if (room(); as room) {
        <section class="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div class="space-y-5 xl:col-span-2">
            <div class="surface-card overflow-hidden">
              <img [src]="assetUrl(activeImage())" [alt]="room.nameEn" class="h-80 w-full object-cover" />
              @if (room.gallery.length > 1) {
                <div class="flex gap-2 overflow-x-auto p-3">
                  @for (image of room.gallery; track image) {
                    <button
                      type="button"
                      class="h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition"
                      [class.border-[var(--brand)]]="image === activeImage()"
                      [class.border-transparent]="image !== activeImage()"
                      (click)="activeImage.set(image)"
                    >
                      <img [src]="assetUrl(image)" [alt]="room.nameEn" class="h-full w-full object-cover" loading="lazy" />
                    </button>
                  }
                </div>
              }
            </div>

            <div class="surface-card">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p class="text-[11px] font-semibold text-[var(--ink-muted)]" dir="rtl">{{ room.nameAr }}</p>
                  <h1 class="mt-1 font-display text-2xl font-extrabold tracking-[-0.03em] text-[var(--ink)]">
                    {{ room.nameEn }}
                  </h1>
                  <p class="mt-1 text-sm font-medium text-[var(--brand)]">{{ room.taglineEn }}</p>
                </div>
                <span class="rounded-full bg-[var(--surface-muted)] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                  {{ room.slug }}
                </span>
              </div>
              <p class="mt-4 text-sm leading-6 text-[var(--ink-muted)]">{{ room.descriptionEn }}</p>
              <ul class="mt-4 flex flex-wrap gap-2">
                @for (tag of room.tagsEn; track tag) {
                  <li class="rounded-full border border-[var(--line)] px-3 py-1 text-[11px] font-semibold text-[var(--ink-muted)]">{{ tag }}</li>
                }
              </ul>
            </div>

            <div class="surface-card">
              <h2 class="font-display text-base font-bold text-[var(--ink)]">Included in this room</h2>
              <ul class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                @for (amenity of room.amenities; track amenity.slug) {
                  <li class="flex items-center gap-3 rounded-xl border border-[var(--line)] px-3 py-2.5">
                    <img [src]="assetUrl(amenity.icon)" [alt]="amenity.nameEn" class="h-6 w-6 object-contain" loading="lazy" />
                    <span class="text-xs font-semibold text-[var(--ink)]">{{ amenity.nameEn }}</span>
                  </li>
                } @empty {
                  <li class="text-xs text-[var(--ink-muted)]">No amenities listed for this room.</li>
                }
              </ul>
            </div>
          </div>

          <aside class="space-y-5">
            <div class="surface-card xl:sticky xl:top-24">
              <p class="eyebrow">Nightly rate</p>
              <p class="mt-2 font-display text-3xl font-extrabold tracking-[-0.04em] text-[var(--ink)]">
                {{ price() }}
              </p>
              <p class="mt-1 text-xs text-[var(--ink-muted)]">
                {{ room.currency }} per night, as the website serves it.
              </p>
              <dl class="mt-5 space-y-2 border-t border-[var(--line)] pt-4 text-xs">
                <div class="flex justify-between">
                  <dt class="text-[var(--ink-muted)]">Room type</dt>
                  <dd class="font-semibold text-[var(--ink)]">{{ room.nameEn }}</dd>
                </div>
                <div class="flex justify-between">
                  <dt class="text-[var(--ink-muted)]">Amenities</dt>
                  <dd class="font-semibold text-[var(--ink)]">{{ room.amenities.length }}</dd>
                </div>
                <div class="flex justify-between">
                  <dt class="text-[var(--ink-muted)]">Gallery photos</dt>
                  <dd class="font-semibold text-[var(--ink)]">{{ room.gallery.length }}</dd>
                </div>
              </dl>
              <p class="mt-4 rounded-xl bg-[var(--surface-muted)] px-3 py-2.5 text-[11px] leading-5 text-[var(--ink-muted)]">
                VAT and promo codes are booking rules in the web app, not catalog content, so they are not shown here.
              </p>
              <a routerLink="/rooms" class="btn-secondary mt-4 w-full justify-center">
                <i class="pi pi-arrow-left text-[10px]"></i> All rooms
              </a>
            </div>
          </aside>
        </section>
        }
      }
    </div>
  `,
})
export class RoomDetailComponent implements OnInit {
  protected readonly assetUrl = assetUrl;
  private readonly catalog = inject(CatalogService);
  private readonly route = inject(ActivatedRoute);

  readonly status = signal<Status>('loading');
  readonly error = signal('');
  readonly room = signal<RoomCatalogItem | null>(null);
  readonly activeImage = signal('');
  readonly slug = this.route.snapshot.paramMap.get('slug') ?? '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.status.set('loading');
    this.error.set('');
    this.catalog.room(this.slug).subscribe({
      next: (room) => {
        this.room.set(room);
        this.activeImage.set(room.image || room.gallery[0] || '');
        this.status.set('ready');
      },
      error: (error: unknown) => {
        this.error.set(describeError(error));
        this.status.set(error instanceof HttpErrorResponse && error.status === 404 ? 'not-found' : 'error');
      },
    });
  }

  price(): string {
    const room = this.room();
    if (!room) return '';
    return `${new Intl.NumberFormat('en-SA', { maximumFractionDigits: 0 }).format(room.pricePerNightMinor / 100)} ${room.currency}`;
  }
}
