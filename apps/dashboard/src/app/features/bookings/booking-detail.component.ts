import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import type { Booking } from '@duset/shared';
import { BookingsService } from '../../core/api/bookings.service';
import { describeError } from '../../core/api/describe-error';

type Status = 'loading' | 'ready' | 'error' | 'not-found';

/**
 * One reservation, from GET /api/bookings/:id, with the cancel action
 * (POST /api/bookings/:id/cancel). The amounts are the ones the API computed
 * when the booking was made; the page never recomputes them.
 */
@Component({
  selector: 'app-booking-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="animate-in space-y-6">
      <nav class="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
        <a routerLink="/bookings" class="hover:text-[var(--brand)]">Bookings</a>
        <i class="pi pi-angle-right text-[9px]"></i>
        <span class="font-semibold text-[var(--ink)]">{{ id }}</span>
      </nav>

      @if (status() === 'loading') {
        <section class="surface-card space-y-3 p-5 sm:p-6">
          <div class="h-6 w-40 animate-pulse rounded bg-[var(--surface-muted)]"></div>
          <div class="h-4 w-64 animate-pulse rounded bg-[var(--surface-muted)]"></div>
          <div class="h-24 animate-pulse rounded-xl bg-[var(--surface-muted)]"></div>
        </section>
      } @else if (status() === 'not-found') {
        <section class="surface-card p-10 text-center">
          <i class="pi pi-search text-2xl text-[var(--ink-muted)]"></i>
          <h1 class="mt-3 font-display text-lg font-bold text-[var(--ink)]">Reservation not found</h1>
          <p class="mt-1 text-sm text-[var(--ink-muted)]">There is no reservation “{{ id }}” on this account.</p>
          <a routerLink="/bookings" class="btn-primary mt-5">Back to bookings</a>
        </section>
      } @else if (status() === 'error') {
        <section class="surface-card p-10 text-center" role="alert">
          <i class="pi pi-exclamation-triangle text-2xl text-[var(--brand-dark)]"></i>
          <h1 class="mt-3 font-display text-lg font-bold text-[var(--ink)]">We couldn’t load this reservation</h1>
          <p class="mt-1 text-sm text-[var(--ink-muted)]">{{ error() }}</p>
          <div class="mt-5 flex justify-center gap-2">
            <button type="button" class="btn-primary" (click)="load()">Try again</button>
            <a routerLink="/bookings" class="btn-secondary">Back to bookings</a>
          </div>
        </section>
      } @else {
        @if (booking(); as stay) {
        <section class="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p class="eyebrow mb-2">Reservation</p>
            <h1 class="page-heading font-mono">{{ stay.id }}</h1>
            <p class="mt-1 text-sm text-[var(--ink-muted)]">
              {{ stay.guestName }} · {{ stay.email }}
            </p>
          </div>
          <span
            class="rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em]"
            [ngClass]="{
              'bg-[var(--brand-soft)] text-[var(--brand-dark)]': stay.status === 'confirmed',
              'bg-[var(--surface-muted)] text-[var(--ink-muted)]': stay.status === 'cancelled'
            }"
          >
            {{ stay.status }}
          </span>
        </section>

        @if (notice()) {
          <p class="rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-4 py-3 text-xs font-medium text-[var(--ink)]">
            {{ notice() }}
          </p>
        }

        <div class="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <section class="surface-card min-w-0 space-y-4 p-5 sm:p-6 xl:col-span-2">
            <h2 class="font-display text-base font-bold text-[var(--ink)]">Stay</h2>
            <dl class="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <div>
                <dt class="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-muted)]">Check in</dt>
                <dd class="mt-1 font-semibold text-[var(--ink)]">{{ stay.checkIn }}</dd>
              </div>
              <div>
                <dt class="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-muted)]">Check out</dt>
                <dd class="mt-1 font-semibold text-[var(--ink)]">{{ stay.checkOut }}</dd>
              </div>
              <div>
                <dt class="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-muted)]">Nights</dt>
                <dd class="mt-1 font-semibold text-[var(--ink)]">{{ stay.nights }}</dd>
              </div>
              <div>
                <dt class="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-muted)]">Arrival</dt>
                <dd class="mt-1 font-semibold text-[var(--ink)]">{{ stay.arrivalTime }}</dd>
              </div>
            </dl>

            <div class="border-t border-[var(--line)] pt-4">
              <h2 class="font-display text-base font-bold text-[var(--ink)]">Guest</h2>
              <dl class="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                <div>
                  <dt class="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-muted)]">Name</dt>
                  <dd class="mt-1 text-[var(--ink)]">{{ stay.guestName }}</dd>
                </div>
                <div>
                  <dt class="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-muted)]">Email</dt>
                  <dd class="mt-1 break-all text-[var(--ink)]">{{ stay.email }}</dd>
                </div>
                <div>
                  <dt class="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-muted)]">Phone</dt>
                  <dd class="mt-1 text-[var(--ink)]">{{ stay.phone || '—' }}</dd>
                </div>
              </dl>
            </div>

            <div class="border-t border-[var(--line)] pt-4">
              <h2 class="font-display text-base font-bold text-[var(--ink)]">Room and requests</h2>
              <p class="mt-2 text-sm text-[var(--ink)]">
                Room <span class="font-mono text-xs">{{ stay.roomId }}</span>
              </p>
              <p class="mt-2 text-sm text-[var(--ink-muted)]">
                {{ stay.requests || 'No special requests.' }}
              </p>
              <p class="mt-3 text-xs text-[var(--ink-muted)]">
                Booked {{ bookedAt() }}{{ stay.promo ? ' · promo ' + stay.promo : '' }}
              </p>
            </div>
          </section>

          <section class="surface-card min-w-0 space-y-4 p-5 sm:p-6">
            <h2 class="font-display text-base font-bold text-[var(--ink)]">Total</h2>
            <dl class="space-y-2 text-xs">
              <div class="flex items-baseline justify-between gap-3">
                <dt class="min-w-0 text-[var(--ink-muted)]">{{ money(stay.ratePerNight) }} × {{ stay.nights }} nights</dt>
                <dd class="shrink-0 whitespace-nowrap text-[var(--ink)]">{{ money(stay.subtotal) }}</dd>
              </div>
              @if (stay.discount > 0) {
                <div class="flex items-baseline justify-between gap-3">
                  <dt class="min-w-0 text-[var(--ink-muted)]">Discount</dt>
                  <dd class="shrink-0 whitespace-nowrap text-[var(--ink)]">−{{ money(stay.discount) }}</dd>
                </div>
              }
              <div class="flex items-baseline justify-between gap-3">
                <dt class="min-w-0 text-[var(--ink-muted)]">VAT</dt>
                <dd class="shrink-0 whitespace-nowrap text-[var(--ink)]">{{ money(stay.vat) }}</dd>
              </div>
              <div class="flex items-baseline justify-between gap-3 border-t border-[var(--line)] pt-3 text-sm font-bold">
                <dt class="min-w-0 text-[var(--ink)]">Paid on arrival</dt>
                <dd class="shrink-0 whitespace-nowrap text-[var(--ink)]">{{ money(stay.total) }}</dd>
              </div>
            </dl>

            @if (stay.status === 'confirmed') {
              <div class="border-t border-[var(--line)] pt-4">
                @if (confirming()) {
                  <p class="text-xs leading-5 text-[var(--ink-muted)]">
                    Cancelling frees {{ stay.checkIn }} to {{ stay.checkOut }} for other guests. This cannot be
                    undone.
                  </p>
                  <div class="mt-3 flex flex-col gap-2">
                    <button type="button" class="btn-primary h-10" [disabled]="cancelling()" (click)="cancel()">
                      @if (cancelling()) {
                        <i class="pi pi-spin pi-spinner text-xs"></i> Cancelling…
                      } @else {
                        Yes, cancel this reservation
                      }
                    </button>
                    <button type="button" class="btn-secondary h-10" [disabled]="cancelling()" (click)="confirming.set(false)">
                      Keep it
                    </button>
                  </div>
                } @else {
                  <button type="button" class="btn-secondary h-10 w-full" (click)="confirming.set(true)">
                    Cancel reservation
                  </button>
                }
              </div>
            }

            @if (cancelError()) {
              <p class="text-xs text-[var(--brand-dark)]" role="alert">{{ cancelError() }}</p>
            }
          </section>
        </div>
        }
      }
    </div>
  `,
})
export class BookingDetailComponent implements OnInit {
  private readonly bookingsService = inject(BookingsService);
  private readonly route = inject(ActivatedRoute);

  readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  readonly status = signal<Status>('loading');
  readonly error = signal('');
  readonly booking = signal<Booking | null>(null);
  readonly confirming = signal(false);
  readonly cancelling = signal(false);
  readonly cancelError = signal('');
  readonly notice = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.status.set('loading');
    this.error.set('');
    this.bookingsService.get(this.id).subscribe({
      next: (booking) => {
        this.booking.set(booking);
        this.status.set('ready');
      },
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 404) {
          this.status.set('not-found');
          return;
        }
        this.error.set(describeError(error));
        this.status.set('error');
      },
    });
  }

  cancel(): void {
    if (this.cancelling()) return;
    this.cancelling.set(true);
    this.cancelError.set('');

    this.bookingsService.cancel(this.id).subscribe({
      next: (booking) => {
        this.cancelling.set(false);
        this.confirming.set(false);
        this.booking.set(booking);
        this.notice.set(`Reservation ${booking.id} is cancelled. The dates are free again.`);
      },
      error: (error: unknown) => {
        this.cancelling.set(false);
        this.cancelError.set(describeError(error));
      },
    });
  }

  /** The API already sends major units (SAR), so this only formats them. */
  money(amount: number): string {
    return `${new Intl.NumberFormat('en-SA', { maximumFractionDigits: 2 }).format(amount)} SAR`;
  }

  bookedAt(): string {
    const booking = this.booking();
    if (!booking) return '';
    return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(
      new Date(booking.createdAt),
    );
  }
}
