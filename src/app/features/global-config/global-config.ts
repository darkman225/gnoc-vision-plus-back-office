import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { forkJoin } from 'rxjs';
import { GlobalConfigService } from '../../core/services/global-config.service';
import { AlertThresholds, GLOBAL_CONFIG_KEYS, PasswordPolicyConfig } from '../../core/models';

@Component({
  selector: 'app-global-config',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSlideToggleModule,
  ],
  templateUrl: './global-config.html',
  styleUrl: './global-config.scss',
})
export class GlobalConfig implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly configService = inject(GlobalConfigService);
  private readonly snackBar = inject(MatSnackBar);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    hcFailureRateWarningPercent: [10, [Validators.required, Validators.min(0), Validators.max(100)]],
    hcFailureRateCriticalPercent: [25, [Validators.required, Validators.min(0), Validators.max(100)]],
    consecutiveFailuresBeforeAlert: [3, [Validators.required, Validators.min(1)]],
    hcAutoFrequencyMinutes: [60, [Validators.required, Validators.min(1)]],
    logRetentionDays: [365, [Validators.required, Validators.min(1)]],
    minLength: [12, [Validators.required, Validators.min(8)]],
    requireUppercase: [true],
    requireLowercase: [true],
    requireDigit: [true],
    requireSpecialChar: [true],
    previousPasswordsForbidden: [5, [Validators.required, Validators.min(0)]],
    expiryDays: [90, [Validators.required, Validators.min(0)]],
    timezone: ['Europe/Paris', [Validators.required]],
  });

  ngOnInit(): void {
    this.configService.list().subscribe({
      next: (entries) => {
        const byKey = new Map(entries.map((entry) => [entry.key, entry.value]));
        const alertThresholds = byKey.get(GLOBAL_CONFIG_KEYS.alertThresholds) as AlertThresholds | undefined;
        const passwordPolicy = byKey.get(GLOBAL_CONFIG_KEYS.passwordPolicy) as PasswordPolicyConfig | undefined;
        const hcAutoFrequencyMinutes = byKey.get(GLOBAL_CONFIG_KEYS.hcAutoFrequencyMinutes) as number | undefined;
        const logRetentionDays = byKey.get(GLOBAL_CONFIG_KEYS.logRetentionDays) as number | undefined;
        const timezone = byKey.get(GLOBAL_CONFIG_KEYS.timezone) as string | undefined;

        // Fresh installs have no seeded GlobalConfig rows yet (contract: the
        // key/value store starts empty and is populated on first save) — fall
        // back to the form's current defaults for any key not found.
        this.form.patchValue({
          ...(alertThresholds ?? {}),
          ...(hcAutoFrequencyMinutes !== undefined ? { hcAutoFrequencyMinutes } : {}),
          ...(logRetentionDays !== undefined ? { logRetentionDays } : {}),
          ...(passwordPolicy ?? {}),
          ...(timezone !== undefined ? { timezone } : {}),
        });
        this.loading.set(false);
      },
      error: () => {
        // Backend may not be running yet — keep sane client-side defaults so the form is usable.
        this.loading.set(false);
      },
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);
    const value = this.form.getRawValue();

    const alertThresholds: AlertThresholds = {
      hcFailureRateWarningPercent: value.hcFailureRateWarningPercent,
      hcFailureRateCriticalPercent: value.hcFailureRateCriticalPercent,
      consecutiveFailuresBeforeAlert: value.consecutiveFailuresBeforeAlert,
    };
    const passwordPolicy: PasswordPolicyConfig = {
      minLength: value.minLength,
      requireUppercase: value.requireUppercase,
      requireLowercase: value.requireLowercase,
      requireDigit: value.requireDigit,
      requireSpecialChar: value.requireSpecialChar,
      previousPasswordsForbidden: value.previousPasswordsForbidden,
      expiryDays: value.expiryDays,
    };

    // The backend persists one row per key (PUT /config/:key) — save the 5
    // logical groups in parallel and report success/failure together.
    forkJoin([
      this.configService.set(GLOBAL_CONFIG_KEYS.alertThresholds, alertThresholds),
      this.configService.set(GLOBAL_CONFIG_KEYS.hcAutoFrequencyMinutes, value.hcAutoFrequencyMinutes),
      this.configService.set(GLOBAL_CONFIG_KEYS.logRetentionDays, value.logRetentionDays),
      this.configService.set(GLOBAL_CONFIG_KEYS.passwordPolicy, passwordPolicy),
      this.configService.set(GLOBAL_CONFIG_KEYS.timezone, value.timezone),
    ]).subscribe({
      next: () => {
        this.saving.set(false);
        this.snackBar.open('Global configuration saved.', 'Dismiss', { duration: 3000 });
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(error.error?.message ?? 'Could not save configuration.');
      },
    });
  }
}
