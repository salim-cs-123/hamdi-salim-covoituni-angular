import { Injectable, computed, inject, signal } from '@angular/core';
import { Trip, TripFilters } from '../core/models';
import { TripService } from './trip.service';

const DEFAULT_FILTERS: TripFilters = { origin: '', destination: '', date: '', maxPrice: null, minSeats: 1 };

// State management with Signals: writable signals hold the state, computed() derives from it.
@Injectable({ providedIn: 'root' })
export class TripStore {
  private readonly api = inject(TripService);

  readonly trips = signal<Trip[]>([]);
  readonly filters = signal<TripFilters>(DEFAULT_FILTERS);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  // Derived state: recomputed automatically when `trips` changes.
  readonly count = computed(() => this.trips().length);
  readonly totalSeatsLeft = computed(() => this.trips().reduce((sum, t) => sum + t.seatsAvailable, 0));
  readonly cheapest = computed(() =>
    this.trips().reduce<Trip | null>((best, t) => (best === null || t.pricePerSeat < best.pricePerSeat ? t : best), null),
  );

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.search(this.filters()).subscribe({
      next: (page) => {
        this.trips.set(page.items);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les trajets.');
        this.loading.set(false);
      },
    });
  }

  setFilters(patch: Partial<TripFilters>): void {
    this.filters.update((f) => ({ ...f, ...patch }));
    this.load();
  }
}
