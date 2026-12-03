import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ToastService } from '../core/toast.service';
import { TripInput } from '../core/models';
import { TripFormComponent } from './trip-form.component';
import { TripService } from './trip.service';

@Component({
  selector: 'app-trip-create',
  imports: [TripFormComponent],
  template: `
    <h1>Publier un trajet</h1>
    <app-trip-form (submitted)="create($event)" />
  `,
})
export class TripCreateComponent {
  private readonly trips = inject(TripService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  create(input: TripInput): void {
    this.trips.create(input).subscribe(() => {
      this.toast.show('Trajet publié.');
      void this.router.navigate(['/trips']);
    });
  }
}
