import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { SidebarService } from '../../services/sidebar.service';
import { AuthService } from '../../core/api/auth.service';
import { TooltipComponent } from '../ui/tooltip.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, TooltipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--canvas)]/95 backdrop-blur-md transition-colors duration-300">
      <div class="mx-auto flex h-[5.25rem] w-full items-center gap-3 px-4 sm:px-7 xl:px-10">
        <button
          type="button"
          (click)="toggleMobileSidebar()"
          class="icon-button md:hidden"
          aria-label="Open navigation">
          <i class="pi pi-bars text-lg"></i>
        </button>

        <!-- The sidebar carries the brand from md up; below that it is off-canvas, so the header keeps the mark. -->
        <a routerLink="/dashboard" class="flex shrink-0 items-center md:hidden" aria-label="Duset Hotel Suites dashboard">
          <img
            src="/logos/duset-logo.webp"
            alt="Duset Hotel Suites"
            class="h-11 w-auto rounded-lg bg-white/95 p-1.5 shadow-sm sm:h-12"
          />
        </a>

        <div class="ml-auto flex items-center gap-1.5 sm:gap-2">
          <a routerLink="/dashboard" class="hidden rounded-full px-3 py-2 text-xs font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] sm:block">
            Overview
          </a>
          <a routerLink="/rooms" class="hidden rounded-full px-3 py-2 text-xs font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] sm:block">
            Rooms
          </a>
          <a routerLink="/bookings" class="hidden rounded-full px-3 py-2 text-xs font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] sm:block">
            Bookings
          </a>

          <div class="mx-1 hidden h-7 w-px bg-[var(--line)] sm:block"></div>

          <app-tooltip [text]="isDarkMode() ? 'Light mode' : 'Dark mode'" position="bottom">
            <button
              type="button"
              (click)="toggleDarkMode()"
              class="icon-button hover:text-[var(--ink)]"
              aria-label="Toggle color mode">
              <i [class]="isDarkMode() ? 'pi pi-sun' : 'pi pi-moon'"></i>
            </button>
          </app-tooltip>

          @if (auth.signedIn()) {
            <div class="flex items-center gap-1.5 rounded-full border border-[var(--line)] py-1 pl-1.5 pr-1 sm:gap-2 sm:pl-3">
              <a
                routerLink="/account"
                class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--brand-soft)] text-[10px] font-bold uppercase tracking-[0.04em] text-[var(--brand-dark)] sm:hidden"
                [attr.aria-label]="'Account for ' + (auth.user()?.email ?? '')">
                {{ initials() }}
              </a>
              <span class="hidden max-w-[12rem] truncate text-[11px] font-semibold text-[var(--ink)] sm:block">
                {{ auth.user()?.email }}
              </span>
              @if (auth.isStaff()) {
                <span class="hidden rounded-full bg-[var(--brand-soft)] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-[var(--brand-dark)] sm:inline-block">
                  Staff
                </span>
              }
              <a
                routerLink="/account"
                class="hidden rounded-full px-3 py-1.5 text-[11px] font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] sm:block">
                Account
              </a>
              <button
                type="button"
                (click)="signOut()"
                class="icon-button h-8 w-8 shrink-0 sm:hidden"
                aria-label="Sign out">
                <i class="pi pi-sign-out text-xs"></i>
              </button>
              <button
                type="button"
                (click)="signOut()"
                class="hidden rounded-full px-3 py-1.5 text-[11px] font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] sm:block">
                Sign out
              </button>
            </div>
          } @else {
            <a routerLink="/sign-in" class="btn-primary !px-4 !py-2 !text-xs">Sign in</a>
          }
        </div>
      </div>
    </header>
  `,
})
export class HeaderComponent {
  private readonly sidebarService = inject(SidebarService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);

  readonly isDarkMode = signal(this.getInitialDarkMode());

  /** Two letters for the round account button the header shows below sm. */
  readonly initials = computed(() => {
    const user = this.auth.user();
    const parts = `${user?.name ?? ''} ${user?.email ?? ''}`.split(/[\s@._-]+/).filter(Boolean);
    const letters = `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`;
    return letters ? letters.toUpperCase() : '?';
  });

  constructor() {
    effect(() => {
      document.documentElement.classList.toggle('dark', this.isDarkMode());
      localStorage.setItem('theme', this.isDarkMode() ? 'dark' : 'light');
    });
  }

  toggleMobileSidebar(): void {
    this.sidebarService.toggleMobileSidebar();
  }

  toggleDarkMode(): void {
    this.isDarkMode.update((value) => !value);
  }

  signOut(): void {
    this.auth.signOut();
    void this.router.navigate(['/sign-in']);
  }

  private getInitialDarkMode(): boolean {
    const saved = localStorage.getItem('theme');
    return saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
}
