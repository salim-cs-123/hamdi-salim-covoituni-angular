import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Booking, Page, Trip, TripFilters, TripInput } from '../core/models';

// All HTTP access for trips lives here: components never call HttpClient directly.
@Injectable({ providedIn: 'root' })
export class TripService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/trips';

  search(filters: Partial<TripFilters> = {}, page = 1): Observable<Page<Trip>> {
    let params = new HttpParams().set('page', page);
    if (filters.origin) params = params.set('origin', filters.origin);
    if (filters.destination) params = params.set('destination', filters.destination);
    if (filters.date) params = params.set('date', filters.date);
    if (filters.maxPrice !== null && filters.maxPrice !== undefined) params = params.set('maxPrice', filters.maxPrice);
    if (filters.minSeats && filters.minSeats > 1) params = params.set('minSeats', filters.minSeats);
    return this.http.get<Page<Trip>>(this.base, { params });
  }

  mine(): Observable<Trip[]> {
    return this.http.get<Trip[]>(`${this.base}/mine`);
  }

  get(id: number): Observable<Trip> {
    return this.http.get<Trip>(`${this.base}/${id}`);
  }

  create(input: TripInput): Observable<Trip> {
    return this.http.post<Trip>(this.base, input);
  }

  update(id: number, input: TripInput): Observable<Trip> {
    return this.http.put<Trip>(`${this.base}/${id}`, input);
  }

  cancel(id: number): Observable<Trip> {
    return this.http.post<Trip>(`${this.base}/${id}/cancel`, {});
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  bookings(id: number): Observable<Booking[]> {
    return this.http.get<Booking[]>(`${this.base}/${id}/bookings`);
  }
}
