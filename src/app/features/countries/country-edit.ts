import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CountriesService } from '../../core/services/countries.service';

// Code must match CreateCountryDto's backend pattern (2-10 uppercase
// letters/digits/-/_), kept in sync manually since the frontend doesn't
// share validators with the NestJS DTOs.
const CODE_PATTERN = /^[A-Z0-9_-]{2,10}$/;

@Component({
  selector: 'app-country-edit',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatButtonModule,
    MatInputModule,
    MatIconModule,
  ],
  templateUrl: './country-edit.html',
  styleUrl: './country-edit.scss',
})
export class CountryEdit implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly countriesService = inject(CountriesService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly countryCode = signal<string | null>(null);
  readonly isNew = computed(() => this.countryCode() === null);
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(CODE_PATTERN)]],
    name: ['', [Validators.required]],
  });

  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('code');
    if (code && code !== 'new') {
      this.countryCode.set(code);
      this.form.controls.code.disable();
      this.loadCountry(code);
    }
  }

  private loadCountry(code: string): void {
    this.countriesService.list().subscribe({
      next: (countries) => {
        const country = countries.find((c) => c.code === code);
        if (country) {
          this.form.patchValue({ code: country.code, name: country.name });
        }
      },
      error: () => this.snackBar.open('Could not load country.', 'Dismiss', { duration: 4000 }),
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    const { code, name } = this.form.getRawValue();

    const call = this.isNew()
      ? this.countriesService.create({ code, name })
      : this.countriesService.update(this.countryCode()!, { name });

    call.subscribe({
      next: (country) => {
        this.submitting.set(false);
        this.snackBar.open('Country saved.', 'Dismiss', { duration: 3000 });
        this.router.navigate(['/countries', country.code]);
      },
      error: (error: HttpErrorResponse) => {
        this.submitting.set(false);
        this.errorMessage.set(error.error?.message ?? 'Could not save country.');
      },
    });
  }
}
