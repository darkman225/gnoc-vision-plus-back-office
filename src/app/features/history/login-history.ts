import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { debounceTime } from 'rxjs';
import { AuditEventType, AuditLog } from '../../core/models';
import { AuditService } from '../../core/services/audit.service';

const LOGIN_EVENT_TYPES = [
  AuditEventType.LOGIN_SUCCESS,
  AuditEventType.LOGIN_FAILED,
  AuditEventType.LOGOUT,
  AuditEventType.PASSWORD_CHANGED,
  AuditEventType.ACCOUNT_LOCKED,
];

@Component({
  selector: 'app-login-history',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './login-history.html',
  styleUrl: './history-tables.scss',
})
export class LoginHistory implements OnInit {
  private readonly auditService = inject(AuditService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);

  readonly eventTypes = LOGIN_EVENT_TYPES;
  readonly rows = signal<AuditLog[]>([]);
  readonly total = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(20);
  readonly loading = signal(false);
  readonly displayedColumns = ['createdAt', 'eventType', 'userId', 'ip', 'result'];

  readonly filterForm = this.fb.group({
    userId: [''],
    eventType: [''],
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
    const { userId, eventType, dateFrom, dateTo } = this.filterForm.getRawValue();

    this.auditService
      .list({
        userId: userId || undefined,
        eventType: (eventType || undefined) as AuditEventType | undefined,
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
          this.snackBar.open('Could not load login history.', 'Dismiss', { duration: 4000 });
        },
      });
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  exportCsv(): void {
    // The backend has no CSV export for audit logs yet (only `reports` does).
    this.snackBar.open('CSV export is not available yet for this history.', 'Dismiss', { duration: 4000 });
  }
}
