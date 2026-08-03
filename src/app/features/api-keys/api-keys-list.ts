import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiKey } from '../../core/models';
import { ApiKeysService } from '../../core/services/api-keys.service';
import { HasPermissionDirective } from '../../core/permissions/has-permission.directive';
import { CreateApiKeyDialog } from './create-api-key-dialog';

@Component({
  selector: 'app-api-keys-list',
  standalone: true,
  imports: [
    DatePipe,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatTooltipModule,
    HasPermissionDirective,
  ],
  templateUrl: './api-keys-list.html',
  styleUrl: './api-keys-list.scss',
})
export class ApiKeysList implements OnInit {
  private readonly apiKeysService = inject(ApiKeysService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly apiKeys = signal<ApiKey[]>([]);
  readonly loading = signal(true);
  readonly displayedColumns = ['name', 'scopes', 'createdAt', 'lastUsedAt', 'status', 'actions'];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.apiKeysService.list().subscribe({
      next: (apiKeys) => {
        this.apiKeys.set(apiKeys);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.snackBar.open('Could not load API keys.', 'Dismiss', { duration: 4000 });
      },
    });
  }

  openCreateDialog(): void {
    this.dialog
      .open(CreateApiKeyDialog, { width: '520px', disableClose: true })
      .afterClosed()
      .subscribe((created) => {
        if (created) {
          this.load();
        }
      });
  }

  revoke(apiKey: ApiKey): void {
    if (!confirm(`Revoke API key "${apiKey.name}"? Any script using it will immediately lose access.`)) {
      return;
    }
    this.apiKeysService.revoke(apiKey.id).subscribe({
      next: () => {
        this.snackBar.open('API key revoked.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: () => this.snackBar.open('Could not revoke API key.', 'Dismiss', { duration: 4000 }),
    });
  }
}
