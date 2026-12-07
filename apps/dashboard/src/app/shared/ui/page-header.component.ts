import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * The block every page opens with: an eyebrow, the page heading, an optional
 * subtitle and a slot for the page's own controls. The four pages used to copy
 * this markup with slightly different spacing, so they drifted; there is one
 * copy now.
 *
 * A page that needs markup in the subtitle (a badge, a link) projects it with
 * `<span slot="subtitle">` instead of passing `subtitle`.
 */
@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
      <div class="min-w-0 xl:flex-1">
        <p class="eyebrow mb-2">{{ eyebrow }}</p>
        <h1 class="page-heading">{{ title }}</h1>
        @if (subtitle) {
          <p class="mt-1 text-sm text-[var(--ink-muted)]">{{ subtitle }}</p>
        }
        <ng-content select="[slot='subtitle']"></ng-content>
      </div>
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
        <ng-content></ng-content>
      </div>
    </section>
  `,
})
export class PageHeaderComponent {
  @Input({ required: true }) eyebrow!: string;
  @Input({ required: true }) title!: string;
  @Input() subtitle = '';
}
