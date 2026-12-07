import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { AuthUser } from '@duset/shared';
import { AuthService } from '../../core/api/auth.service';
import { AccountComponent } from './account.component';

const staff: AuthUser = { name: 'Admin', email: 'admin@example.com', phone: '', memberSince: 1, role: 'staff' };

describe('AccountComponent', () => {
  let fixture: ComponentFixture<AccountComponent>;
  let http: HttpTestingController;
  let component: AccountComponent;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).login('admin@example.com', 'x').subscribe();
    http.expectOne('/api/auth/login').flush({ user: staff, csrfToken: 'csrf-1', signedInAt: 1 });
    fixture = TestBed.createComponent(AccountComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('shows the signed-in email', () => {
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('admin@example.com');
  });

  it('does not call the API for an invalid email form', () => {
    component.submitEmail();
    http.expectNone('/api/auth/change-email');
    expect(component.emailForm.touched).toBeTrue();
  });

  it('refuses a new password that is short or does not match its repeat, without calling the API', () => {
    component.passwordForm.setValue({ currentPassword: 'old password', newPassword: 'short', confirm: 'short' });
    component.submitPassword();
    component.passwordForm.setValue({ currentPassword: 'old password', newPassword: 'a long new one', confirm: 'a different one' });
    component.submitPassword();

    http.expectNone('/api/auth/change-password');
    expect(component.passwordForm.invalid).toBeTrue();
    expect(component.passwordPending()).toBeFalse();
  });

  it('changes the password and tells the person', () => {
    component.passwordForm.setValue({ currentPassword: 'old password', newPassword: 'a long new one', confirm: 'a long new one' });
    component.submitPassword();
    http.expectOne('/api/auth/change-password').flush({ user: staff, csrfToken: 'csrf-2' });

    expect(component.passwordNotice()).toContain('Password changed');
    expect(component.passwordError()).toBe('');
  });

  it('shows the API sentence when the current password is wrong', () => {
    component.passwordForm.setValue({ currentPassword: 'wrong', newPassword: 'a long new one', confirm: 'a long new one' });
    component.submitPassword();
    http
      .expectOne('/api/auth/change-password')
      .flush({ message: 'The current password is not correct' }, { status: 400, statusText: 'Bad Request' });

    expect(component.passwordError()).toBe('The current password is not correct');
  });

  it('changes the email and shows the new address', () => {
    component.emailForm.setValue({ newEmail: 'new@example.com', currentPassword: 'old password' });
    component.submitEmail();
    http.expectOne('/api/auth/change-email').flush({ user: { ...staff, email: 'new@example.com' } });

    expect(component.emailNotice()).toContain('new@example.com');
  });

  it('shows the API sentence when the email is taken', () => {
    component.emailForm.setValue({ newEmail: 'taken@example.com', currentPassword: 'old password' });
    component.submitEmail();
    http
      .expectOne('/api/auth/change-email')
      .flush({ message: 'An account with that email already exists' }, { status: 409, statusText: 'Conflict' });

    expect(component.emailError()).toBe('An account with that email already exists');
  });
});
