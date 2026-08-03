import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CreatedApiKey } from '../../core/models';
import { ApiKeysService } from '../../core/services/api-keys.service';

// The only scope actually checked anywhere today is 'execution.report'
// (ApiKeyGuard on POST /executions/report) — extend this list as new
// machine-to-machine scopes are added on the backend.
const KNOWN_SCOPES = ['execution.report'];

@Component({
  selector: 'app-create-api-key-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './create-api-key-dialog.html',
  styleUrl: './create-api-key-dialog.scss',
})
export class CreateApiKeyDialog {
  private readonly fb = inject(FormBuilder);
  private readonly apiKeysService = inject(ApiKeysService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialogRef = inject(MatDialogRef<CreateApiKeyDialog>);

  readonly knownScopes = KNOWN_SCOPES;
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly created = signal<CreatedApiKey | null>(null);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    scopes: [[KNOWN_SCOPES[0]], [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.apiKeysService.create(this.form.getRawValue()).subscribe({
      next: (created) => {
        this.submitting.set(false);
        this.created.set(created);
      },
      error: (error: HttpErrorResponse) => {
        this.submitting.set(false);
        this.errorMessage.set(error.error?.message ?? 'Could not create API key.');
      },
    });
  }

  copyKey(): void {
    const key = this.created()?.rawKey;
    if (!key) return;
    navigator.clipboard.writeText(key).then(
      () => this.snackBar.open('Key copied to clipboard.', 'Dismiss', { duration: 2500 }),
      () => this.snackBar.open('Could not copy — select and copy manually.', 'Dismiss', { duration: 4000 }),
    );
  }

  done(): void {
    // Signals success to the list (which reloads) — the raw key was only
    // ever in this dialog's state and is discarded the moment it closes.
    this.dialogRef.close(true);
  }
}
