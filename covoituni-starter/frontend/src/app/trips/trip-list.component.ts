import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TripCardComponent } from '../shared/trip-card/trip-card.component';
import { TripStore } from './trip.store';

@Component({
  selector: 'app-trip-list',
  imports: [ReactiveFormsModule, TripCardComponent],
  template: `
    <h1>Trajets disponibles</h1>

    <form [formGroup]="form" (ngSubmit)="search()">
      <input formControlName="origin" placeholder="Départ" />
      <input formControlName="destination" placeholder="Arrivée" />
      <input type="date" formControlName="date" />
      <button type="submit">Rechercher</button>
    </form>

    @if (store.loading()) {
      <p>Chargement…</p>
    } @else if (store.error()) {
      <p class="error">{{ store.error() }}</p>
    } @else {
      <p>{{ store.count() }} trajet(s) · {{ store.totalSeatsLeft() }} place(s) disponible(s)</p>
      @for (trip of store.trips(); track trip.id) {
        <app-trip-card [trip]="trip" (book)="open($event)" />
      } @empty {
        <p>Aucun trajet ne correspond à votre recherche.</p>
      }
    }
  `,
})
export class TripListComponent implements OnInit {
  protected readonly store = inject(TripStore);
  private readonly router = inject(Router);

  protected readonly form = inject(FormBuilder).nonNullable.group({ origin: [''], destination: [''], date: [''] });

  ngOnInit(): void {
    this.store.load();
  }

  search(): void {
    this.store.setFilters(this.form.getRawValue());
  }

  open(id: number): void {
    // Route parameter: /trips/:id  (the detail page is yours to write, see app.routes.ts)
    void this.router.navigate(['/trips', id]);
  }
}
