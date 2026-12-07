import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SidebarService } from '../../services/sidebar.service';

interface NavItem {
  label: string;
  route: string;
  icon: string;
}

/**
 * Navigation lists only pages that have an API behind them. The parked modules
 * are named in the footer, directly above the collapse control, so they stay
 * put instead of scrolling away with the list.
 *
 * Below md the sidebar is always an icon rail (4.5rem); the header menu button
 * opens the full drawer over it. Every nav item is a 44px tile with a 20px
 * icon box centred on both axes, so the active background is exactly the tile.
 */
@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      a.nav-active {
        background-color: var(--brand-soft);
        color: var(--brand-dark);
      }
      a.nav-link:hover {
        background-color: var(--surface-muted);
        color: var(--ink);
      }
    `,
  ],
  template: `
    <aside
      [ngClass]="asideWidth()"
      class="fixed bottom-0 left-0 top-[5.25rem] z-50 flex flex-col border-r border-[var(--line)] bg-[var(--surface)] transition-all duration-300 md:sticky md:bottom-auto md:h-[calc(100vh-5.25rem)] md:translate-x-0">
      <nav class="flex-1 overflow-y-auto px-3 py-6">
        <p *ngIf="showLabels()" class="eyebrow mb-4 px-3">Content</p>
        <div class="flex w-full flex-col gap-2" [class.items-center]="!showLabels()">
          <a
            *ngFor="let item of navItems"
            [routerLink]="item.route"
            routerLinkActive="nav-active"
            [routerLinkActiveOptions]="{ exact: item.route === '/dashboard' }"
            (click)="closeMobileSidebar()"
            [ngClass]="navItemClass()"
            [attr.title]="showLabels() ? null : item.label"
            [attr.aria-label]="item.label">
            <span class="grid h-5 w-5 shrink-0 place-items-center">
              <i [class]="item.icon + ' text-base leading-none'"></i>
            </span>
            <span *ngIf="showLabels()" class="truncate">{{ item.label }}</span>
          </a>
        </div>
      </nav>

      <div class="flex flex-col items-center gap-3 border-t border-[var(--line)] p-4">
        <div *ngIf="showLabels()" class="w-full rounded-xl border border-dashed border-[var(--line)] px-3 py-3">
          <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--ink-muted)]">Parked</p>
          <p class="mt-2 text-[11px] leading-5 text-[var(--ink-muted)]">
            Tenants, leases, work orders, financial analytics, reporting, map, notifications and settings stay in the
            repo until their endpoints exist.
          </p>
        </div>

        <button
          type="button"
          (click)="toggleSidebar()"
          class="hidden h-10 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] md:flex"
          [ngClass]="{ 'w-full': !isCollapsed() }"
          [attr.aria-label]="isCollapsed() ? 'Expand menu' : 'Collapse menu'">
          <i [class]="(isCollapsed() ? 'pi pi-angle-right' : 'pi pi-angle-left') + ' text-lg'"></i>
          <span *ngIf="!isCollapsed()" class="ml-2 text-xs">Collapse menu</span>
        </button>

        <button
          *ngIf="isMobileSidebarOpen()"
          type="button"
          (click)="closeMobileSidebar()"
          class="flex h-10 w-full items-center justify-center gap-2 rounded-lg text-xs font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] md:hidden">
          <i class="pi pi-times text-sm"></i> Close menu
        </button>

        <button
          *ngIf="!isMobileSidebarOpen()"
          type="button"
          (click)="openMobileSidebar()"
          class="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] md:hidden"
          aria-label="Open menu">
          <i class="pi pi-bars text-base"></i>
        </button>
      </div>
    </aside>
    <div
      *ngIf="isMobileSidebarOpen()"
      (click)="closeMobileSidebar()"
      class="fixed inset-0 z-40 bg-[var(--ink)]/40 backdrop-blur-sm md:hidden"></div>
  `,
})
export class SidebarComponent {
  private readonly sidebarService = inject(SidebarService);

  readonly isCollapsed = this.sidebarService.isSidebarCollapsed;
  readonly isMobileSidebarOpen = this.sidebarService.isMobileSidebarOpen;

  private readonly narrowQuery =
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(max-width: 767px)') : null;
  private readonly isNarrow = signal(this.narrowQuery?.matches ?? false);

  /** Labels and the parked note show in the expanded sidebar and in the mobile drawer. */
  readonly showLabels = computed(
    () => this.isMobileSidebarOpen() || (!this.isNarrow() && !this.isCollapsed()),
  );

  readonly navItems: NavItem[] = [
    { label: 'Dashboard', route: '/dashboard', icon: 'pi pi-th-large' },
    { label: 'Rooms', route: '/rooms', icon: 'pi pi-building' },
    { label: 'Bookings', route: '/bookings', icon: 'pi pi-calendar' },
    { label: 'Account', route: '/account', icon: 'pi pi-user' },
  ];

  constructor() {
    this.narrowQuery?.addEventListener('change', (event) => this.isNarrow.set(event.matches));
  }

  asideWidth(): string {
    if (this.isMobileSidebarOpen()) {
      return 'w-64';
    }
    if (this.isNarrow()) {
      return 'w-[4.5rem]';
    }
    return this.isCollapsed() ? 'w-[5rem]' : 'w-64';
  }

  navItemClass(): string {
    const base =
      'nav-link group relative flex h-11 items-center rounded-lg text-sm font-medium text-[var(--ink-muted)] transition-all duration-200';
    return this.showLabels() ? `${base} w-full justify-start gap-3 px-3` : `${base} w-11 justify-center px-0`;
  }

  toggleSidebar(): void {
    this.sidebarService.toggleSidebarCollapse(!this.isCollapsed());
  }

  closeMobileSidebar(): void {
    this.sidebarService.closeMobileSidebar();
  }

  openMobileSidebar(): void {
    this.sidebarService.openMobileSidebar();
  }
}
