import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { CatalogService } from '../../core/api/catalog.service';
import { describeError } from '../../core/api/describe-error';
import { CardComponent } from '../../shared/ui/card.component';
import { LoadingSkeletonComponent } from '../../shared/ui/loading-skeleton.component';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';

interface Stat {
  label: string;
  value: number | null;
  icon: string;
  hint: string;
  /** Only set when a page shows that content. */
  link?: string;
}

type Status = 'loading' | 'ready' | 'error';

/**
 * Overview of what the API actually serves. Every number here is a count of
 * rows the API returned; nothing is placeholder data.
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, CardComponent, LoadingSkeletonComponent, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="animate-in space-y-6">
      <app-page-header [eyebrow]="today" title="Dashboard" subtitle="Duset Hotel Suites content, read live from the catalog API.">
        <a routerLink="/rooms" class="btn-primary self-start sm:self-auto">
          <i class="pi pi-building text-xs"></i> Browse rooms
        </a>
      </app-page-header>

      @if (status() === 'error') {
        <section class="surface-card p-8 text-center" role="alert">
          <i class="pi pi-exclamation-triangle text-2xl text-[var(--brand-dark)]"></i>
          <h2 class="mt-3 font-display text-lg font-bold text-[var(--ink)]">The API isn’t answering</h2>
          <p class="mt-1 text-sm text-[var(--ink-muted)]">{{ error() }}</p>
          <button type="button" class="btn-primary mt-5" (click)="load()">
            <i class="pi pi-refresh text-xs"></i> Try again
          </button>
        </section>
      } @else {
        <section class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          @for (stat of stats(); track stat.label) {
            <app-card padding="sm">
              <div class="flex items-start justify-between">
                <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-dark)]">
                  <i [class]="stat.icon + ' text-sm'"></i>
                </span>
                @if (stat.link) {
                  <a [routerLink]="stat.link" class="text-[11px] font-semibold text-[var(--brand)] hover:underline">Open</a>
                }
              </div>
              @if (status() === 'loading') {
                <app-loading-skeleton type="text" height="28px" width="4rem" class="mt-3 block" />
                <app-loading-skeleton type="text" height="12px" width="6rem" class="mt-2 block" />
              } @else {
                <p class="mt-3 font-display text-3xl font-extrabold tracking-[-0.04em] text-[var(--ink)]">
                  {{ stat.value ?? '—' }}
                </p>
                <p class="mt-1 text-xs font-semibold text-[var(--ink)]">{{ stat.label }}</p>
                <p class="mt-0.5 text-[11px] text-[var(--ink-muted)]">{{ stat.hint }}</p>
              }
            </app-card>
          }
        </section>

        <section class="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <article class="surface-card xl:col-span-2">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-base font-bold text-[var(--ink)]">Content the API serves</h2>
              <span class="rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                Read only
              </span>
            </div>
            <ul class="mt-4 divide-y divide-[var(--line)]">
              @for (endpoint of endpoints; track endpoint.path) {
                <li class="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p class="text-xs font-semibold text-[var(--ink)]">{{ endpoint.title }}</p>
                    <p class="text-[11px] text-[var(--ink-muted)]">{{ endpoint.note }}</p>
                  </div>
                  <code class="rounded-lg bg-[var(--surface-muted)] px-2 py-1 text-[11px] font-semibold text-[var(--ink)]">
                    {{ endpoint.path }}
                  </code>
                </li>
              }
            </ul>
          </article>

          <article class="surface-card">
            <h2 class="font-display text-base font-bold text-[var(--ink)]">Not wired yet</h2>
            <p class="mt-1 text-[11px] leading-5 text-[var(--ink-muted)]">
              These pages are kept in the repo as the style reference. They have no endpoint today, so they are out of
              routing and off the sidebar.
            </p>
            <ul class="mt-4 flex flex-wrap gap-1.5">
              @for (parked of parkedPages; track parked) {
                <li class="rounded-full border border-[var(--line)] px-2.5 py-1 text-[10px] font-semibold text-[var(--ink-muted)]">
                  {{ parked }}
                </li>
              }
            </ul>
            <p class="mt-4 rounded-xl bg-[var(--surface-muted)] px-3 py-2.5 text-[11px] leading-5 text-[var(--ink-muted)]">
              Every page here needs a staff sign-in, and the session is an httpOnly cookie the API sets. Nothing on these
              pages is mocked: the counts and lists above are the live catalog.
            </p>
          </article>
        </section>
      }
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private readonly catalog = inject(CatalogService);

  readonly status = signal<Status>('loading');
  readonly error = signal('');
  readonly counts = signal<{ rooms: number | null; amenities: number | null; attractions: number | null; photos: number | null }>({
    rooms: null,
    amenities: null,
    attractions: null,
    photos: null,
  });

  readonly today = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  readonly endpoints = [
    { title: 'Room catalog', path: 'GET /api/rooms', note: 'Every room type with prices, tags and amenities' },
    { title: 'Room detail', path: 'GET /api/rooms/:slug', note: 'One room by slug' },
    { title: 'Amenities', path: 'GET /api/amenities', note: 'Core and extra amenities' },
    { title: 'Attractions', path: 'GET /api/attractions', note: 'Nearby places on the site' },
    { title: 'Gallery', path: 'GET /api/gallery', note: 'Gallery sections and their photos' },
  ];

  readonly parkedPages = [
    'Tenants',
    'Leases',
    'Work orders',
    'Financial analytics',
    'Reporting',
    'Map',
    'Notifications',
    'Settings',
  ];

  readonly stats = computed<Stat[]>(() => {
    const counts = this.counts();
    return [
      { label: 'Room types', value: counts.rooms, icon: 'pi pi-building', hint: 'Bookable rooms in the catalog', link: '/rooms' },
      { label: 'Amenities', value: counts.amenities, icon: 'pi pi-sparkles', hint: 'Including the core room set' },
      { label: 'Attractions', value: counts.attractions, icon: 'pi pi-map-marker', hint: 'Nearby places the site lists' },
      { label: 'Gallery photos', value: counts.photos, icon: 'pi pi-images', hint: 'Across every gallery section' },
    ];
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.status.set('loading');
    this.error.set('');
    forkJoin({
      rooms: this.catalog.rooms().pipe(catchError(() => of(null))),
      amenities: this.catalog.amenities().pipe(catchError(() => of(null))),
      attractions: this.catalog.attractions().pipe(catchError(() => of(null))),
      gallery: this.catalog.gallery().pipe(catchError(() => of(null))),
    }).subscribe({
      next: (result) => {
        if (!result.rooms && !result.amenities && !result.attractions && !result.gallery) {
          this.error.set(describeError({ status: 0 }));
          this.status.set('error');
          return;
        }
        this.counts.set({
          rooms: result.rooms?.length ?? null,
          amenities: result.amenities?.length ?? null,
          attractions: result.attractions?.length ?? null,
          photos: result.gallery ? result.gallery.reduce((total, category) => total + category.images.length, 0) : null,
        });
        this.status.set('ready');
      },
      error: (error: unknown) => {
        this.error.set(describeError(error));
        this.status.set('error');
      },
    });
  }
}
