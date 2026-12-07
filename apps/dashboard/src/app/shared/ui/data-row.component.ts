import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-data-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4',
  },
  template: `
    <div class="min-w-0">
      <p class="text-xs font-semibold text-[var(--ink)]">{{ title }}</p>
      @if (note) {
        <p class="mt-0.5 text-[11px] leading-4 text-[var(--ink-muted)]">{{ note }}</p>
      }
    </div>
    <div class="shrink-0">
      <ng-content></ng-content>
    </div>
  `,
})
export class DataRowComponent {
  @Input({ required: true }) title!: string;
  @Input() note?: string;
}
