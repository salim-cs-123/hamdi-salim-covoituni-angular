import { DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Trip } from '../../core/models';
import { DtPipe } from '../dt.pipe';
import { TimeUntilPipe } from '../time-until.pipe';

// Reusable "dumb" component: data in through @Input, events out through @Output.
@Component({
  selector: 'app-trip-card',
  imports: [DatePipe, DtPipe, TimeUntilPipe],
  template: `
    <article class="card">
      <h3>{{ trip.origin }} → {{ trip.destination }}</h3>
      <p>{{ trip.departureAt | date: 'dd/MM/yyyy HH:mm' }} · {{ trip.departureAt | timeUntil }}</p>
      <p class="price">{{ trip.pricePerSeat | dt }} / place</p>
      @if (trip.carModel) {
        <p>{{ trip.carModel }} {{ trip.carColor }}</p>
      }
      @if (trip.seatsAvailable > 0) {
        <p>{{ trip.seatsAvailable }} place(s) restante(s)</p>
        <button type="button" (click)="book.emit(trip.id)">Voir / réserver</button>
      } @else {
        <p class="full">Complet</p>
      }
    </article>
  `,
})
export class TripCardComponent {
  @Input({ required: true }) trip!: Trip;
  @Output() book = new EventEmitter<number>();
}
