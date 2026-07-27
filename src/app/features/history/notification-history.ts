import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { debounceTime } from 'rxjs';
import { Notification } from '../../core/models';
import { NotificationsAdminService } from '../../core/services/notifications-admin.service';

@Component({
  selector: 'app-notification-history',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './notification-history.html',
  styleUrl: './history-tables.scss',
})
export class NotificationHistory implements OnInit {
  private readonly notificationsService = inject(NotificationsAdminService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);

  readonly rows = signal<Notification[]>([]);
  readonly total = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(20);
  readonly loading = signal(false);
  readonly displayedColumns = ['createdAt', 'level', 'title', 'read'];

  // GET /notifications only supports a `read` filter and is scoped to the
  // signed-in admin's own notifications (see NotificationsAdminService).
  readonly filterForm = this.fb.group({
    read: [''],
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
    const { read } = this.filterForm.getRawValue();

    this.notificationsService
      .list({
        read: read === '' || read == null ? undefined : read === 'true',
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
          this.snackBar.open('Could not load notification history.', 'Dismiss', { duration: 4000 });
        },
      });
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }
}
