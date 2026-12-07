import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { AuthService } from '../../core/api/auth.service';
import { describeError } from '../../core/api/describe-error';
import { BadgeComponent } from '../../shared/ui/badge.component';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';

/** The API's own sentence when it sent one ("The current password is not correct"). */
export function apiMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const message = (error.error as { message?: string | string[] } | null)?.message;
    if (Array.isArray(message)) return message.join(', ');
    if (typeof message === 'string' && message) return message;
  }
  return describeError(error);
}

const passwordsMatch = (group: AbstractControl): ValidationErrors | null => {
  const next = group.get('newPassword')?.value as string | undefined;
  const again = group.get('confirm')?.value as string | undefined;
  return next && again && next !== again ? { mismatch: true } : null;
};

/**
 * The signed-in account: change the email you sign in with, and change the
 * password. Both ask for the current password, so a left-open browser cannot be
 * used to take the account over.
 */
@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, BadgeComponent, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="animate-in space-y-6">
      <app-page-header eyebrow="Your account" title="Account">
        <p slot="subtitle" class="mt-1 text-sm text-[var(--ink-muted)]">
          Signed in as <strong class="text-[var(--ink)]">{{ auth.user()?.email }}</strong>
          @if (auth.isStaff()) {
            <app-badge variant="success" class="ml-1">Staff</app-badge>
          }
        </p>
      </app-page-header>

      <div class="grid gap-6 lg:grid-cols-2">
        <form class="surface-card space-y-4 p-6" [formGroup]="emailForm" (ngSubmit)="submitEmail()" data-testid="email-form">
          <div>
            <h2 class="text-lg font-bold text-[var(--ink)]">Change email</h2>
            <p class="mt-1 text-sm text-[var(--ink-muted)]">The new email is what you sign in with from now on.</p>
          </div>
          <div>
            <label class="mb-1.5 block text-xs font-semibold text-[var(--ink)]" for="new-email">New email</label>
            <input id="new-email" class="input-field h-11 w-full" type="email" formControlName="newEmail" autocomplete="email" />
            @if (emailForm.controls.newEmail.touched && emailForm.controls.newEmail.invalid) {
              <p class="mt-1.5 text-xs text-[var(--brand-dark)]">Enter a valid email address.</p>
            }
          </div>
          <div>
            <label class="mb-1.5 block text-xs font-semibold text-[var(--ink)]" for="email-password">Current password</label>
            <input id="email-password" class="input-field h-11 w-full" type="password" formControlName="currentPassword" autocomplete="current-password" />
            @if (emailForm.controls.currentPassword.touched && emailForm.controls.currentPassword.invalid) {
              <p class="mt-1.5 text-xs text-[var(--brand-dark)]">Enter your current password.</p>
            }
          </div>
          @if (emailNotice()) {
            <p class="rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2 text-xs font-medium text-[var(--ink)]" role="status">{{ emailNotice() }}</p>
          }
          @if (emailError()) {
            <p class="rounded-lg border border-[var(--line)] bg-[var(--brand-soft)] px-3 py-2 text-xs font-medium text-[var(--brand-dark)]" role="alert">{{ emailError() }}</p>
          }
          <button type="submit" class="btn-primary h-11 w-full" [disabled]="emailPending()">
            {{ emailPending() ? 'Saving…' : 'Change email' }}
          </button>
        </form>

        <form class="surface-card space-y-4 p-6" [formGroup]="passwordForm" (ngSubmit)="submitPassword()" data-testid="password-form">
          <div>
            <h2 class="text-lg font-bold text-[var(--ink)]">Change password</h2>
            <p class="mt-1 text-sm text-[var(--ink-muted)]">Every other signed-in browser is signed out when you change it.</p>
          </div>
          <div>
            <label class="mb-1.5 block text-xs font-semibold text-[var(--ink)]" for="current-password">Current password</label>
            <input id="current-password" class="input-field h-11 w-full" type="password" formControlName="currentPassword" autocomplete="current-password" />
            @if (passwordForm.controls.currentPassword.touched && passwordForm.controls.currentPassword.invalid) {
              <p class="mt-1.5 text-xs text-[var(--brand-dark)]">Enter your current password.</p>
            }
          </div>
          <div>
            <label class="mb-1.5 block text-xs font-semibold text-[var(--ink)]" for="new-password">New password</label>
            <input id="new-password" class="input-field h-11 w-full" type="password" formControlName="newPassword" autocomplete="new-password" />
            @if (passwordForm.controls.newPassword.touched && passwordForm.controls.newPassword.invalid) {
              <p class="mt-1.5 text-xs text-[var(--brand-dark)]">Use at least 8 characters.</p>
            }
          </div>
          <div>
            <label class="mb-1.5 block text-xs font-semibold text-[var(--ink)]" for="confirm-password">Repeat the new password</label>
            <input id="confirm-password" class="input-field h-11 w-full" type="password" formControlName="confirm" autocomplete="new-password" />
            @if (passwordForm.controls.confirm.touched && passwordForm.errors?.['mismatch']) {
              <p class="mt-1.5 text-xs text-[var(--brand-dark)]">The two passwords do not match.</p>
            }
          </div>
          @if (passwordNotice()) {
            <p class="rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-2 text-xs font-medium text-[var(--ink)]" role="status">{{ passwordNotice() }}</p>
          }
          @if (passwordError()) {
            <p class="rounded-lg border border-[var(--line)] bg-[var(--brand-soft)] px-3 py-2 text-xs font-medium text-[var(--brand-dark)]" role="alert">{{ passwordError() }}</p>
          }
          <button type="submit" class="btn-primary h-11 w-full" [disabled]="passwordPending()">
            {{ passwordPending() ? 'Saving…' : 'Change password' }}
          </button>
        </form>
      </div>
    </div>
  `,
})
export class AccountComponent {
  readonly auth = inject(AuthService);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly emailForm = this.formBuilder.group({
    newEmail: this.formBuilder.control('', [Validators.required, Validators.email]),
    currentPassword: this.formBuilder.control('', [Validators.required]),
  });
  readonly emailPending = signal(false);
  readonly emailError = signal('');
  readonly emailNotice = signal('');

  readonly passwordForm = this.formBuilder.group(
    {
      currentPassword: this.formBuilder.control('', [Validators.required]),
      newPassword: this.formBuilder.control('', [Validators.required, Validators.minLength(8)]),
      confirm: this.formBuilder.control('', [Validators.required]),
    },
    { validators: passwordsMatch },
  );
  readonly passwordPending = signal(false);
  readonly passwordError = signal('');
  readonly passwordNotice = signal('');

  submitEmail(): void {
    if (this.emailPending()) return;
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }
    const { newEmail, currentPassword } = this.emailForm.getRawValue();
    this.emailPending.set(true);
    this.emailError.set('');
    this.emailNotice.set('');
    this.auth.changeEmail(currentPassword, newEmail.trim()).subscribe({
      next: (user) => {
        this.emailPending.set(false);
        this.emailForm.reset();
        this.emailNotice.set(`Done. You now sign in with ${user.email}.`);
      },
      error: (error: unknown) => {
        this.emailPending.set(false);
        this.emailError.set(apiMessage(error));
      },
    });
  }

  submitPassword(): void {
    if (this.passwordPending()) return;
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    this.passwordPending.set(true);
    this.passwordError.set('');
    this.passwordNotice.set('');
    this.auth.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.passwordPending.set(false);
        this.passwordForm.reset();
        this.passwordNotice.set('Password changed. Other signed-in browsers were signed out.');
      },
      error: (error: unknown) => {
        this.passwordPending.set(false);
        this.passwordError.set(apiMessage(error));
      },
    });
  }
}
