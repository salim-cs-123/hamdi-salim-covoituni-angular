import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot } from '@angular/router';
import { AuthService } from './auth.service';
import { guestGuard } from './auth.guard';

describe('guestGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  afterEach(() => localStorage.clear());

  it('redirects authenticated users to trips', () => {
    localStorage.setItem('covoituni.token', 'existing-token');
    const result = TestBed.runInInjectionContext(() =>
      guestGuard({} as ActivatedRouteSnapshot, { url: '/register' } as RouterStateSnapshot),
    );

    expect(TestBed.inject(Router).serializeUrl(result as ReturnType<Router['createUrlTree']>)).toBe('/trips');
  });

  it('allows unauthenticated users', () => {
    const result = TestBed.runInInjectionContext(() =>
      guestGuard({} as ActivatedRouteSnapshot, { url: '/register' } as RouterStateSnapshot),
    );

    expect(result).toBe(true);
    expect(TestBed.inject(AuthService).isLoggedIn()).toBe(false);
  });
});
