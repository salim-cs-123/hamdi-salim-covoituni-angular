import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { AuthResponse, RegisterInput } from './models';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('registers an account, stores the returned session, and sends the expected input', () => {
    const input: RegisterInput = {
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@example.test',
      password: 'Passw0rd!',
      phone: '20123456',
    };
    const response: AuthResponse = {
      token: 'signup-token',
      user: {
        id: 8,
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@example.test',
        phone: '20123456',
        role: 'USER',
      },
    };

    service.register(input).subscribe();
    const request = http.expectOne('/api/auth/register');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(input);
    request.flush(response);

    expect(service.token()).toBe(response.token);
    expect(service.user()).toEqual(response.user);
    expect(service.isLoggedIn()).toBe(true);
  });
});
