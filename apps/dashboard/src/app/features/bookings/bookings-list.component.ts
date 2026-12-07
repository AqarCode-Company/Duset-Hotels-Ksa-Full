import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Booking } from '@duset/shared';
import { AuthService } from '../../core/api/auth.service';
import { BookingScope, BookingsService } from '../../core/api/bookings.service';
import { describeError } from '../../core/api/describe-error';
import { BadgeComponent } from '../../shared/ui/badge.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { LoadingSkeletonComponent } from '../../shared/ui/loading-skeleton.component';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';
import { SearchBarComponent } from '../../shared/ui/search-bar.component';

type Status = 'loading' | 'ready' | 'error';
type StatusFilter = 'all' | 'confirmed' | 'cancelled';

/**
 * Reservations from GET /api/bookings. A guest account sees its own; a staff
 * account can switch to every reservation (scope=all). Nothing is rendered from
 * local placeholder data.
 */
@Component({
  selector: 'app-bookings-list',
  standalone: true,
  imports: [CommonModule, RouterLink, BadgeComponent, EmptyStateComponent, LoadingSkeletonComponent, PageHeaderComponent, SearchBarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="animate-in space-y-6">
      <app-page-header
        eyebrow="Reservations"
        title="Bookings"
        [subtitle]="scope() === 'all' ? 'Every reservation on the property, from GET /api/bookings?scope=all.' : 'Reservations on your account, from GET /api/bookings.'"
      >
          @if (auth.isStaff()) {
            <div class="flex rounded-lg border border-[var(--line)] p-1" role="group" aria-label="Reservation scope">
              <button
                type="button"
                class="whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition"
                [ngClass]="scope() === 'mine' ? 'bg-[var(--brand-soft)] text-[var(--brand-dark)]' : 'text-[var(--ink-muted)]'"
                (click)="setScope('mine')"
              >
                Mine
              </button>
              <button
                type="button"
                class="whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition"
                [ngClass]="scope() === 'all' ? 'bg-[var(--brand-soft)] text-[var(--brand-dark)]' : 'text-[var(--ink-muted)]'"
                (click)="setScope('all')"
              >
                All reservations
              </button>
            </div>
          }

          <app-search-bar placeholder="Reference, guest, room..." class="w-full sm:w-60" (search)="search.set($event)" />

          <select
            class="input-field h-11 w-full sm:w-40"
            aria-label="Filter by status"
            [value]="statusFilter()"
            (change)="onStatusFilter($event)"
          >
            <option value="all">All statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button type="button" class="btn-secondary h-11" (click)="load()">
            <i class="pi pi-refresh text-xs"></i> Refresh
          </button>
      </app-page-header>

      @if (status() === 'loading') {
        <section class="surface-card space-y-3 p-5 sm:p-6" aria-label="Loading reservations">
          @for (placeholder of skeletons; track placeholder) {
            <app-loading-skeleton type="rectangle" height="48px" />
          }
        </section>
      } @else if (status() === 'error') {
        <section class="surface-card p-8 text-center" role="alert">
          <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand-dark)]">
            <i class="pi pi-exclamation-triangle"></i>
          </span>
          <h2 class="mt-4 font-display text-lg font-bold text-[var(--ink)]">We couldn’t load the reservations</h2>
          <p class="mx-auto mt-2 max-w-md text-sm text-[var(--ink-muted)]">
            {{ error() }}
          </p>
          <button type="button" class="btn-primary mt-5" (click)="load()">
            <i class="pi pi-refresh text-xs"></i> Try again
          </button>
        </section>
      } @else if (!filtered().length) {
        <section class="surface-card">
          <app-empty-state
            icon="pi-calendar"
            [title]="bookings().length ? 'Nothing matches that search' : 'No reservations yet'"
            [description]="bookings().length ? 'No reservation matches that search.' : 'No reservations here yet.'"
          />
        </section>
      } @else {
        <section class="data-table">
          <div class="overflow-x-auto">
            <table class="w-full min-w-[46rem] text-left text-sm">
              <thead>
                <tr class="border-b border-[var(--line)] text-[10px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                  <th class="px-5 py-3 font-bold">Reference</th>
                  <th class="px-5 py-3 font-bold">Guest</th>
                  <th class="px-5 py-3 font-bold">Room</th>
                  <th class="px-5 py-3 font-bold">Stay</th>
                  <th class="px-5 py-3 font-bold">Nights</th>
                  <th class="px-5 py-3 font-bold">Total</th>
                  <th class="px-5 py-3 font-bold">Status</th>
                  <th class="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                @for (booking of filtered(); track booking.id) {
                  <tr class="border-b border-[var(--line)] last:border-0 hover:bg-[var(--surface-muted)]/60">
                    <td class="px-5 py-4">
                      <a
                        [routerLink]="['/bookings', booking.id]"
                        class="whitespace-nowrap font-mono text-xs font-semibold text-[var(--ink)] hover:text-[var(--brand)]"
                      >
                        {{ booking.id }}
                      </a>
                    </td>
                    <td class="px-5 py-4">
                      <p class="font-semibold text-[var(--ink)]">{{ booking.guestName }}</p>
                      <p class="text-xs text-[var(--ink-muted)]">{{ booking.email }}</p>
                    </td>
                    <td class="whitespace-nowrap px-5 py-4 text-xs text-[var(--ink-muted)]">{{ booking.roomId }}</td>
                    <td class="whitespace-nowrap px-5 py-4 text-xs text-[var(--ink)]">
                      {{ booking.checkIn }} → {{ booking.checkOut }}
                    </td>
                    <td class="px-5 py-4 text-xs text-[var(--ink)]">{{ booking.nights }}</td>
                    <td class="whitespace-nowrap px-5 py-4 text-xs font-bold text-[var(--ink)]">{{ money(booking.total) }}</td>
                    <td class="px-5 py-4">
                      <app-badge [variant]="booking.status === 'confirmed' ? 'success' : 'default'">
                        {{ booking.status }}
                      </app-badge>
                    </td>
                    <td class="px-5 py-4 text-right">
                      <a [routerLink]="['/bookings', booking.id]" class="btn-secondary !px-3 !py-1.5 !text-xs">
                        Open
                      </a>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    </div>
  `,
})
export class BookingsListComponent implements OnInit {
  private readonly bookingsService = inject(BookingsService);
  readonly auth = inject(AuthService);

  readonly status = signal<Status>('loading');
  readonly error = signal('');
  readonly bookings = signal<Booking[]>([]);
  readonly search = signal('');
  readonly statusFilter = signal<StatusFilter>('all');
  readonly scope = signal<BookingScope>('mine');
  readonly skeletons = [1, 2, 3, 4, 5];

  readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    const wanted = this.statusFilter();
    return this.bookings().filter((booking) => {
      const matchesStatus = wanted === 'all' || booking.status === wanted;
      const haystack = `${booking.id} ${booking.guestName} ${booking.email} ${booking.roomId}`.toLowerCase();
      return matchesStatus && (!term || haystack.includes(term));
    });
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.status.set('loading');
    this.error.set('');
    this.bookingsService.list(this.scope()).subscribe({
      next: (bookings) => {
        this.bookings.set(bookings);
        this.status.set('ready');
      },
      error: (error: unknown) => {
        this.error.set(describeError(error));
        this.status.set('error');
      },
    });
  }

  setScope(scope: BookingScope): void {
    if (scope === this.scope()) return;
    this.scope.set(scope);
    this.load();
  }

  onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  onStatusFilter(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value as StatusFilter);
  }

  /** The API already sends major units (SAR), so this only formats them. */
  money(amount: number): string {
    return `${new Intl.NumberFormat('en-SA', { maximumFractionDigits: 2 }).format(amount)} SAR`;
  }
}
