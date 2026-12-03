import { Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Trip, TripInput } from '../core/models';
import { futureDate, originNotEqualDestination } from '../core/validators';

// <input type="datetime-local"> wants "YYYY-MM-DDTHH:mm" in LOCAL time.
const toLocalInput = (iso: string): string => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

@Component({
  selector: 'app-trip-form',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()">
      <label>Départ <input formControlName="origin" /></label>
      @if (errorOf('origin'); as e) { <small class="error">{{ e }}</small> }

      <label>Arrivée <input formControlName="destination" /></label>
      @if (errorOf('destination'); as e) { <small class="error">{{ e }}</small> }
      @if (form.errors?.['sameOriginDestination'] && form.controls.destination.touched) {
        <small class="error">Le départ et l'arrivée doivent être différents.</small>
      }

      <label>Date et heure <input type="datetime-local" formControlName="departureAt" /></label>
      @if (errorOf('departureAt'); as e) { <small class="error">{{ e }}</small> }

      <label>Places proposées (1 à 8) <input type="number" formControlName="seatsTotal" /></label>
      @if (errorOf('seatsTotal'); as e) { <small class="error">{{ e }}</small> }

      <label>Prix par place (DT) <input type="number" step="0.5" formControlName="pricePerSeat" /></label>
      @if (errorOf('pricePerSeat'); as e) { <small class="error">{{ e }}</small> }

      <label>Voiture (modèle) <input formControlName="carModel" /></label>
      <label>Couleur <input formControlName="carColor" /></label>
      <label>Immatriculation <input formControlName="plate" /></label>
      <label>Description <textarea formControlName="description"></textarea></label>

      <button type="submit">{{ initial ? 'Enregistrer' : 'Publier le trajet' }}</button>
    </form>
  `,
})
export class TripFormComponent implements OnInit {
  @Input() initial?: Trip; // set when editing
  @Output() submitted = new EventEmitter<TripInput>();

  private readonly fb = inject(FormBuilder).nonNullable;

  readonly form = this.fb.group(
    {
      origin: ['', [Validators.required, Validators.minLength(2)]],
      destination: ['', [Validators.required, Validators.minLength(2)]],
      departureAt: ['', [Validators.required, futureDate(60)]], // custom validator
      seatsTotal: [3, [Validators.required, Validators.min(1), Validators.max(8)]],
      pricePerSeat: [0, [Validators.required, Validators.min(0)]],
      carModel: [''],
      carColor: [''],
      plate: [''],
      description: ['', Validators.maxLength(500)],
    },
    { validators: originNotEqualDestination }, // custom cross-field validator
  );

  ngOnInit(): void {
    if (this.initial) {
      this.form.patchValue({ ...this.initial, departureAt: toLocalInput(this.initial.departureAt) });
    }
  }

  errorOf(name: string): string | null {
    const control = this.form.get(name);
    if (!control || !control.touched || !control.errors) return null;
    if (control.errors['required']) return 'Champ obligatoire.';
    if (control.errors['minlength']) return 'Trop court.';
    if (control.errors['min'] || control.errors['max']) return 'Valeur hors limites.';
    if (control.errors['futureDate']) return "Le départ doit être dans plus d'une heure.";
    return 'Valeur invalide.';
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.submitted.emit({
      origin: v.origin.trim(),
      destination: v.destination.trim(),
      departureAt: new Date(v.departureAt).toISOString(),
      seatsTotal: v.seatsTotal,
      pricePerSeat: v.pricePerSeat,
      carModel: v.carModel || undefined,
      carColor: v.carColor || undefined,
      plate: v.plate || undefined,
      description: v.description || undefined,
    });
  }
}
