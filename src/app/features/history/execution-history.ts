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
import { Execution, ExecutionStatus, ExecutionTrigger, ExecutionType, ServiceDomain } from '../../core/models';
import { ExecutionsService } from '../../core/services/executions.service';

@Component({
  selector: 'app-execution-history',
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
  templateUrl: './execution-history.html',
  styleUrl: './history-tables.scss',
})
export class ExecutionHistory implements OnInit {
  private readonly executionsService = inject(ExecutionsService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);

  readonly types = Object.values(ExecutionType);
  readonly services = Object.values(ServiceDomain);
  readonly statuses = Object.values(ExecutionStatus);
  readonly rows = signal<Execution[]>([]);
  readonly total = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(20);
  readonly loading = signal(false);
  readonly displayedColumns = ['startedAt', 'type', 'service', 'equipment', 'status', 'triggeredById', 'justification'];

  readonly filterForm = this.fb.group({
    type: [''],
    service: [''],
    status: [''],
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
    const { type, service, status } = this.filterForm.getRawValue();

    this.executionsService
      .list({
        trigger: ExecutionTrigger.MANUAL,
        type: (type || undefined) as ExecutionType | undefined,
        service: (service || undefined) as ServiceDomain | undefined,
        status: (status || undefined) as ExecutionStatus | undefined,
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
          this.snackBar.open('Could not load execution history.', 'Dismiss', { duration: 4000 });
        },
      });
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  exportCsv(): void {
    // The backend has no CSV export for executions yet (only `reports` does).
    this.snackBar.open('CSV export is not available yet for this history.', 'Dismiss', { duration: 4000 });
  }
}
