import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SidebarService } from '../../services/sidebar.service';
import { TooltipComponent } from '../ui/tooltip.component';

interface NavItem {
  label: string;
  route: string;
  icon: string;
}

/**
 * Navigation lists only pages that have an API behind them. The parked modules
 * are named at the bottom as plain text: their source stays in the repo, but
 * there is nothing to link to yet.
 */
@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, TooltipComponent],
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
      [ngClass]="{
        'w-64': !isCollapsed(),
        'w-[5rem]': isCollapsed(),
        'translate-x-0': isMobileSidebarOpen(),
        '-translate-x-full': !isMobileSidebarOpen(),
      }"
      class="fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[var(--line)] bg-[var(--surface)] transition-all duration-300 md:sticky md:top-[5.25rem] md:h-[calc(100vh-5.25rem)] md:translate-x-0">
      <div class="hidden h-[5.25rem] shrink-0 items-center px-5 md:flex" [class.justify-center]="isCollapsed()">
        <img
          src="/logos/duset-logo.webp"
          alt="Duset Hotel Suites"
          [class]="isCollapsed() ? 'h-9 w-auto rounded-lg bg-white/95 p-1 shadow-sm' : 'h-11 w-auto rounded-lg bg-white/95 p-1.5 shadow-sm'"
        />
      </div>

      <nav class="flex-1 overflow-y-auto px-4 py-6">
        <p *ngIf="!isCollapsed()" class="eyebrow mb-4 w-full px-3">Content</p>
        <div class="flex w-full flex-col gap-2" [class.items-center]="isCollapsed()">
          <a
            *ngFor="let item of navItems"
            [routerLink]="item.route"
            routerLinkActive="nav-active"
            [routerLinkActiveOptions]="{ exact: item.route === '/dashboard' }"
            (click)="closeMobileSidebar()"
            [ngClass]="{ 'justify-center': isCollapsed(), 'w-full': !isCollapsed() }"
            class="nav-link group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--ink-muted)] transition-all duration-200"
            [class.h-11]="isCollapsed()"
            [class.w-11]="isCollapsed()">
            <i [class]="item.icon + ' w-5 flex-shrink-0 text-center text-base'"></i>
            <span *ngIf="!isCollapsed()" class="truncate">{{ item.label }}</span>
            <app-tooltip *ngIf="isCollapsed()" [text]="item.label" position="right">
              <span class="pointer-events-none"></span>
            </app-tooltip>
          </a>
        </div>

        <div *ngIf="!isCollapsed()" class="mt-8 rounded-xl border border-dashed border-[var(--line)] px-3 py-3">
          <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--ink-muted)]">Parked</p>
          <p class="mt-2 text-[11px] leading-5 text-[var(--ink-muted)]">
            Tenants, leases, work orders, financial analytics, reporting, map, notifications and settings stay in the
            repo until their endpoints exist.
          </p>
        </div>
      </nav>

      <div class="flex flex-col items-center gap-3 border-t border-[var(--line)] p-4">
        <app-tooltip [text]="isCollapsed() ? 'Expand' : 'Collapse menu'" position="right">
          <button
            type="button"
            (click)="toggleSidebar()"
            class="hidden h-10 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] md:flex"
            [ngClass]="{ 'w-full': !isCollapsed() }">
            <i [class]="(isCollapsed() ? 'pi pi-angle-right' : 'pi pi-angle-left') + ' text-lg'"></i>
            <span *ngIf="!isCollapsed()" class="ml-2 text-xs">Collapse menu</span>
          </button>
        </app-tooltip>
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

  readonly navItems: NavItem[] = [
    { label: 'Dashboard', route: '/dashboard', icon: 'pi pi-th-large' },
    { label: 'Rooms', route: '/rooms', icon: 'pi pi-building' },
    { label: 'Bookings', route: '/bookings', icon: 'pi pi-calendar' },
    { label: 'Account', route: '/account', icon: 'pi pi-user' },
  ];

  toggleSidebar(): void {
    this.sidebarService.toggleSidebarCollapse(!this.isCollapsed());
  }

  closeMobileSidebar(): void {
    this.sidebarService.closeMobileSidebar();
  }
}
