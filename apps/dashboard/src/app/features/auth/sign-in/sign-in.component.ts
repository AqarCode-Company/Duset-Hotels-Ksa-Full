import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/api/auth.service';
import { describeError } from '../../../core/api/describe-error';

/**
 * The dashboard's own sign-in, against POST /api/auth/login. The session it
 * creates is what the reservations pages use, so a guest account sees its own
 * reservations and a staff account can switch to every reservation.
 */
@Component({
  selector: 'app-sign-in',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-screen items-center justify-center bg-[var(--canvas)] px-4 py-12">
      <div class="w-full max-w-md">
        <div class="flex flex-col items-center text-center">
          <img
            src="/logos/duset-logo.webp"
            alt="Duset Hotel Suites"
            class="h-14 w-auto rounded-lg bg-white/95 p-2 shadow-sm"
          />
          <h1 class="mt-6 font-display text-2xl font-bold tracking-[-0.03em] text-[var(--ink)]">
            Sign in to the dashboard
          </h1>
          <p class="mt-2 text-sm text-[var(--ink-muted)]">Reservations back office for Duset Hotel Suites.</p>
        </div>

        <form class="surface-card mt-8 space-y-5 p-6 sm:p-8" [formGroup]="form" (ngSubmit)="submit()">
          <div>
            <label class="mb-1.5 block text-xs font-semibold text-[var(--ink)]" for="email">Email</label>
            <input
              id="email"
              class="input-field h-11 w-full"
              type="email"
              formControlName="email"
              autocomplete="email"
              placeholder="you@example.com"
            />
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <p class="mt-1.5 text-xs text-[var(--brand-dark)]">Enter the email on the account.</p>
            }
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-semibold text-[var(--ink)]" for="password">Password</label>
            <input
              id="password"
              class="input-field h-11 w-full"
              type="password"
              formControlName="password"
              autocomplete="current-password"
              placeholder="••••••••"
            />
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <p class="mt-1.5 text-xs text-[var(--brand-dark)]">Enter the account password.</p>
            }
          </div>

          @if (error()) {
            <p
              class="rounded-lg border border-[var(--line)] bg-[var(--brand-soft)] px-3 py-2 text-xs font-medium text-[var(--brand-dark)]"
              role="alert"
            >
              {{ error() }}
            </p>
          }

          <button type="submit" class="btn-primary h-11 w-full" [disabled]="pending()">
            @if (pending()) {
              <i class="pi pi-spin pi-spinner text-xs"></i> Signing in…
            } @else {
              Sign in <i class="pi pi-arrow-right text-xs"></i>
            }
          </button>
        </form>

        <p class="mt-6 text-center text-xs leading-5 text-[var(--ink-muted)]">
          Staff accounts are created by an administrator. A staff account can switch to every reservation; a guest
          account created on the website sees its own.
        </p>
      </div>
    </div>
  `,
})
export class SignInComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly form = this.formBuilder.group({
    email: this.formBuilder.control('', [Validators.required, Validators.email]),
    password: this.formBuilder.control('', [Validators.required]),
  });
  readonly pending = signal(false);
  readonly error = signal('');

  submit(): void {
    if (this.pending()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.pending.set(true);
    this.error.set('');
    const { email, password } = this.form.getRawValue();

    this.auth.login(email.trim(), password).subscribe({
      next: () => {
        this.pending.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        void this.router.navigateByUrl(returnUrl && returnUrl.startsWith('/') ? returnUrl : '/dashboard');
      },
      error: (error: unknown) => {
        this.pending.set(false);
        this.error.set(
          error instanceof HttpErrorResponse && (error.status === 401 || error.status === 400)
            ? 'That email and password do not match an account.'
            : describeError(error),
        );
      },
    });
  }
}
