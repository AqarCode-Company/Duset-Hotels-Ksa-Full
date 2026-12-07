import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import type { RoomCatalogItem } from '@duset/shared';
import { CatalogService } from '../../core/api/catalog.service';
import { describeError } from '../../core/api/describe-error';
import { assetUrl } from '../../core/config/asset-url';

type Status = 'loading' | 'ready' | 'error';

/**
 * Room catalog, read from GET /api/rooms. Loading, error (with retry) and empty
 * are separate states; nothing is rendered from local placeholder data.
 */
@Component({
  selector: 'app-rooms-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="animate-in space-y-6">
      <section class="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p class="eyebrow mb-2">Room catalog</p>
          <h1 class="page-heading">Rooms</h1>
          <p class="mt-1 text-sm text-[var(--ink-muted)]">
            Every room type the website serves, straight from GET /api/rooms.
          </p>
        </div>
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label class="sr-only" for="room-search">Search rooms</label>
          <input
            id="room-search"
            class="input-field h-11 w-full sm:w-64"
            type="search"
            placeholder="Search rooms..."
            [value]="search()"
            (input)="onSearch($event)"
          />
          <button type="button" class="btn-secondary h-11" (click)="load()">
            <i class="pi pi-refresh text-xs"></i> Refresh
          </button>
        </div>
      </section>

      @if (status() === 'loading') {
        <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Loading rooms">
          @for (placeholder of skeletons; track placeholder) {
            <div class="dashboard-card">
              <div class="h-44 animate-pulse rounded-xl bg-[var(--surface-muted)]"></div>
              <div class="mt-4 h-4 w-2/3 animate-pulse rounded bg-[var(--surface-muted)]"></div>
              <div class="mt-2 h-3 w-1/2 animate-pulse rounded bg-[var(--surface-muted)]"></div>
            </div>
          }
        </section>
      } @else if (status() === 'error') {
        <section class="surface-card p-8 text-center" role="alert">
          <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand-dark)]">
            <i class="pi pi-exclamation-triangle"></i>
          </span>
          <h2 class="mt-4 font-display text-lg font-bold text-[var(--ink)]">We couldn’t load the rooms</h2>
          <p class="mx-auto mt-2 max-w-md text-sm text-[var(--ink-muted)]">
            The rooms service didn’t answer. Check that the API is running, then try again.
          </p>
          <p class="mt-2 text-xs text-[var(--ink-muted)]/70">{{ error() }}</p>
          <button type="button" class="btn-primary mt-5" (click)="load()">
            <i class="pi pi-refresh text-xs"></i> Try again
          </button>
        </section>
      } @else if (!filtered().length) {
        <section class="surface-card p-10 text-center">
          <i class="pi pi-inbox text-2xl text-[var(--ink-muted)]"></i>
          <p class="mt-3 text-sm text-[var(--ink-muted)]">
            {{ rooms().length ? 'No room matches that search.' : 'The API returned no rooms yet.' }}
          </p>
        </section>
      } @else {
        <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          @for (room of filtered(); track room.id) {
            <article class="dashboard-card group flex flex-col">
              <a [routerLink]="['/rooms', room.slug]" class="relative block overflow-hidden rounded-xl">
                <img
                  [src]="assetUrl(room.image)"
                  [alt]="room.nameEn"
                  class="h-44 w-full object-cover transition duration-700 group-hover:scale-[1.03]"
                  loading="lazy"
                  (error)="onImageError($event, room)"
                />
                <span class="absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white backdrop-blur">
                  {{ room.taglineEn }}
                </span>
              </a>
              <div class="flex flex-1 flex-col">
                <p class="mt-4 text-[11px] font-semibold text-[var(--ink-muted)]" dir="rtl">{{ room.nameAr }}</p>
                <h2 class="mt-0.5 font-display text-lg font-bold tracking-[-0.03em] text-[var(--ink)]">
                  {{ room.nameEn }}
                </h2>
                <p class="mt-1.5 line-clamp-2 text-xs leading-5 text-[var(--ink-muted)]">{{ room.descriptionEn }}</p>
                <ul class="mt-3 flex flex-wrap gap-1.5">
                  @for (tag of room.tagsEn; track tag) {
                    <li class="rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-[10px] font-semibold text-[var(--ink-muted)]">{{ tag }}</li>
                  }
                </ul>
                <div class="mt-auto flex items-center justify-between border-t border-[var(--line)] pt-4">
                  <p class="text-sm font-bold text-[var(--ink)]">
                    {{ price(room.pricePerNightMinor) }}
                    <span class="text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">/ night</span>
                  </p>
                  <a [routerLink]="['/rooms', room.slug]" class="btn-secondary !px-4 !py-2 !text-xs">
                    View <i class="pi pi-arrow-right text-[10px]"></i>
                  </a>
                </div>
              </div>
            </article>
          }
        </section>
      }
    </div>
  `,
})
export class RoomsListComponent implements OnInit {
  protected readonly assetUrl = assetUrl;
  private readonly catalog = inject(CatalogService);

  readonly status = signal<Status>('loading');
  readonly error = signal('');
  readonly rooms = signal<RoomCatalogItem[]>([]);
  readonly search = signal('');
  readonly skeletons = [1, 2, 3, 4, 5, 6];

  readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    if (!term) return this.rooms();
    return this.rooms().filter((room) =>
      `${room.nameEn} ${room.nameAr} ${room.taglineEn} ${room.slug}`.toLowerCase().includes(term),
    );
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.status.set('loading');
    this.error.set('');
    this.catalog.rooms().subscribe({
      next: (rooms) => {
        this.rooms.set(rooms);
        this.status.set('ready');
      },
      error: (error: unknown) => {
        this.error.set(describeError(error));
        this.status.set('error');
      },
    });
  }

  onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  price(minor: number): string {
    return `${new Intl.NumberFormat('en-SA', { maximumFractionDigits: 0 }).format(minor / 100)} SAR`;
  }

  onImageError(event: Event, room: RoomCatalogItem): void {
    const image = event.target as HTMLImageElement;
    image.style.display = 'none';
    image.parentElement?.classList.add('bg-[var(--surface-muted)]');
    image.parentElement?.setAttribute('data-fallback', room.nameEn);
  }
}
