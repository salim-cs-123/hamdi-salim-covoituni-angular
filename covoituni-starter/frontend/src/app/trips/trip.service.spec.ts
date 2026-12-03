import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Page, Trip, TripInput } from '../core/models';
import { TripService } from './trip.service';

describe('TripService', () => {
  let service: TripService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(TripService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify()); // fails the test if an unexpected request was made

  it('search() sends only the filled filters as query params', () => {
    let result: Page<Trip> | undefined;
    service.search({ origin: 'La Marsa', destination: '', maxPrice: 10 }, 2).subscribe((r) => (result = r));

    const req = http.expectOne((r) => r.url === '/api/trips');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('origin')).toBe('La Marsa');
    expect(req.request.params.get('maxPrice')).toBe('10');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.has('destination')).toBe(false);

    const page: Page<Trip> = { items: [], total: 0, page: 2, pageSize: 10 };
    req.flush(page);
    expect(result).toEqual(page);
  });

  it('create() POSTs the trip to /api/trips', () => {
    const input: TripInput = {
      origin: 'Tunis',
      destination: 'Sousse',
      departureAt: new Date(Date.now() + 5 * 3600_000).toISOString(),
      seatsTotal: 3,
      pricePerSeat: 8,
    };
    service.create(input).subscribe();

    const req = http.expectOne('/api/trips');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(input);
    req.flush({});
  });

  it('cancel() POSTs to /api/trips/:id/cancel', () => {
    service.cancel(7).subscribe();
    const req = http.expectOne('/api/trips/7/cancel');
    expect(req.request.method).toBe('POST');
    req.flush({});
  });

  it('remove() sends DELETE /api/trips/:id', () => {
    service.remove(3).subscribe();
    const req = http.expectOne('/api/trips/3');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
