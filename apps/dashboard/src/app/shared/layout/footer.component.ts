import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="mt-12 border-t border-[var(--line)] py-5 text-[var(--ink-muted)]">
      <p class="text-center text-xs">
        &copy; {{ year }} Duset Hotel Suites · Staff dashboard
      </p>
    </footer>
  `,
})
export class FooterComponent {
  readonly year = new Date().getFullYear();
}
