import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, JsonPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { debounceTime } from 'rxjs';
import { AdminChangeDiff, AuditEventType, AuditLog } from '../../core/models';
import { AuditService } from '../../core/services/audit.service';

@Component({
  selector: 'app-admin-change-history',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    JsonPipe,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './admin-change-history.html',
  styleUrl: './history-tables.scss',
})
export class AdminChangeHistory implements OnInit {
  private readonly auditService = inject(AuditService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);

  readonly rows = signal<AuditLog[]>([]);
  readonly total = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(20);
  readonly loading = signal(false);
  readonly expandedRowId = signal<string | null>(null);
  readonly displayedColumns = ['createdAt', 'userId', 'entity', 'result'];

  readonly filterForm = this.fb.group({
    userId: [''],
    dateFrom: [''],
    dateTo: [''],
  });

  ngOnInit(): void {
    this.load();
    this.filterForm.valueChanges.pipe(debounceTime(300)).subscribe(() => {
      this.pageIndex.set(0);
      this.load();
    });
  }

  load(): void {
    this.loading.set(true);
    const { userId, dateFrom, dateTo } = this.filterForm.getRawValue();

    this.auditService
      .list({
        userId: userId || undefined,
        eventType: AuditEventType.ADMIN_CHANGE,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        page: this.pageIndex() + 1,
        pageSize: this.pageSize(),
      })
      .subscribe({
        next: (response) => {
          this.rows.set(response.items);
          this.total.set(response.total);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.snackBar.open('Could not load admin change history.', 'Dismiss', { duration: 4000 });
        },
      });
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  toggleExpand(row: AuditLog): void {
    this.expandedRowId.set(this.expandedRowId() === row.id ? null : row.id);
  }

  diffOf(row: AuditLog): AdminChangeDiff | null {
    const metadata = row.metadata as AdminChangeDiff | null;
    return metadata && 'before' in metadata ? metadata : null;
  }

  entityOf(row: AuditLog): string {
    return this.diffOf(row)?.entity ?? '—';
  }

  exportCsv(): void {
    // The backend has no CSV export for audit logs yet (only `reports` does).
    this.snackBar.open('CSV export is not available yet for this history.', 'Dismiss', { duration: 4000 });
  }
}
