import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { passwordsMatch, phoneNumber, trimmedLength } from '../core/validators';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <h1>Créer un compte</h1>
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <label for="firstName">Prénom</label>
      <input id="firstName" formControlName="firstName" autocomplete="given-name" required />
      @if (form.controls.firstName.touched && form.controls.firstName.invalid) {
        <small class="error">Le prénom doit contenir de 2 à 50 caractères.</small>
      }

      <label for="lastName">Nom</label>
      <input id="lastName" formControlName="lastName" autocomplete="family-name" required />
      @if (form.controls.lastName.touched && form.controls.lastName.invalid) {
        <small class="error">Le nom doit contenir de 2 à 50 caractères.</small>
      }

      <label for="email">Adresse e-mail</label>
      <input id="email" type="email" formControlName="email" autocomplete="email" required />
      @if (form.controls.email.touched && form.controls.email.invalid) {
        <small class="error">Saisissez une adresse e-mail valide.</small>
      }

      <label for="phone">Téléphone</label>
      <input id="phone" type="tel" formControlName="phone" autocomplete="tel" inputmode="numeric" required />
      @if (form.controls.phone.touched && form.controls.phone.invalid) {
        <small class="error">Saisissez un numéro de téléphone à 8 chiffres.</small>
      }

      <label for="university">Université (facultatif)</label>
      <input id="university" formControlName="university" autocomplete="organization" />

      <label for="password">Mot de passe</label>
      <input
        id="password"
        type="password"
        formControlName="password"
        autocomplete="new-password"
        required
      />
      @if (form.controls.password.touched && form.controls.password.invalid) {
        <small class="error">Le mot de passe doit contenir de 8 à 100 caractères.</small>
      }

      <label for="confirm">Confirmer le mot de passe</label>
      <input id="confirm" type="password" formControlName="confirm" autocomplete="new-password" required />
      @if (form.controls.confirm.touched && form.hasError('passwordsMismatch')) {
        <small class="error">Les mots de passe ne correspondent pas.</small>
      }

      <button type="submit" [disabled]="form.invalid || submitting()">
        {{ submitting() ? 'Création…' : 'Créer mon compte' }}
      </button>
    </form>
    <p>Déjà inscrit·e ? <a routerLink="/login">Se connecter</a></p>
  `,
})
export class RegisterComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly submitting = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      firstName: ['', [Validators.required, trimmedLength(2, 50)]],
      lastName: ['', [Validators.required, trimmedLength(2, 50)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
      phone: ['', [Validators.required, phoneNumber]],
      university: ['', Validators.maxLength(100)],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100)]],
      confirm: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const { confirm: _confirm, ...values } = this.form.getRawValue();
    this.auth
      .register({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        phone: values.phone.trim(),
        university: values.university.trim() || undefined,
      })
      .subscribe({
        next: () =>
          void this.router.navigateByUrl(this.route.snapshot.queryParamMap.get('returnUrl') ?? '/trips'),
        error: () => this.submitting.set(false),
      });
  }
}
