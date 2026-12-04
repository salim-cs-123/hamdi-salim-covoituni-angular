import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// Control validator: the date must be at least `minMinutes` in the future.
export const futureDate =
  (minMinutes = 60): ValidatorFn =>
  (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null; // "required" handles the empty case
    const time = new Date(control.value).getTime();
    return time > Date.now() + minMinutes * 60_000 ? null : { futureDate: { minMinutes } };
  };

// Group validator (cross-field): origin and destination must differ.
export const originNotEqualDestination: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const origin = String(group.get('origin')?.value ?? '').trim().toLowerCase();
  const destination = String(group.get('destination')?.value ?? '').trim().toLowerCase();
  return origin && destination && origin === destination ? { sameOriginDestination: true } : null;
};

// Control validator: 8 digits (Tunisian phone number).
export const phoneNumber: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  !control.value || /^\d{8}$/.test(control.value) ? null : { phoneNumber: true };

// Group validator (cross-field): "password" and "confirm" must match.
export const passwordsMatch: ValidatorFn = (group: AbstractControl): ValidationErrors | null =>
  group.get('password')?.value === group.get('confirm')?.value ? null : { passwordsMismatch: true };

export const trimmedLength =
  (min: number, max: number): ValidatorFn =>
  (control: AbstractControl): ValidationErrors | null => {
    const length = typeof control.value === 'string' ? control.value.trim().length : 0;
    if (length === 0) return { required: true };
    if (length < min) return { minlength: { requiredLength: min, actualLength: length } };
    if (length > max) return { maxlength: { requiredLength: max, actualLength: length } };
    return null;
  };
