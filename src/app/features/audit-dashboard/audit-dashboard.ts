import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { forkJoin } from 'rxjs';
import { AuditEventType, AuditLog, User, UserStatus } from '../../core/models';
import { AuditService } from '../../core/services/audit.service';
import { UsersService } from '../../core/services/users.service';

/**
 * "Tableau de bord d'audit" — cahier des charges §6 last row (recommandation
 * d'ajout): suspicious login attempts, inactive accounts, recent critical
 * actions. The contract exposes no dedicated summary endpoint, so this
 * aggregates client-side from `/audit-logs` and `/users` (documented in README).
 */
@Component({
  selector: 'app-audit-dashboard',
  standalone: true,
  imports: [DatePipe, RouterLink, MatCardModule, MatListModule, MatIconModule, MatButtonModule],
  templateUrl: './audit-dashboard.html',
  styleUrl: './audit-dashboard.scss',
})
export class AuditDashboard implements OnInit {
  private readonly auditService = inject(AuditService);
  private readonly usersService = inject(UsersService);

  readonly loading = signal(true);
  readonly suspiciousLogins = signal<AuditLog[]>([]);
  readonly inactiveAccounts = signal<User[]>([]);
  readonly criticalActions = signal<AuditLog[]>([]);

  ngOnInit(): void {
    forkJoin({
      failedLogins: this.auditService.list({ eventType: AuditEventType.LOGIN_FAILED, page: 1, pageSize: 5 }),
      inactive: this.usersService.list({ accountStatus: UserStatus.INACTIVE, page: 1, pageSize: 5 }),
      accountLocks: this.auditService.list({ eventType: AuditEventType.ACCOUNT_LOCKED, page: 1, pageSize: 5 }),
      adminChanges: this.auditService.list({ eventType: AuditEventType.ADMIN_CHANGE, page: 1, pageSize: 5 }),
    }).subscribe({
      next: ({ failedLogins, inactive, accountLocks, adminChanges }) => {
        this.suspiciousLogins.set(failedLogins.items);
        this.inactiveAccounts.set(inactive.items);
        this.criticalActions.set(
          [...accountLocks.items, ...adminChanges.items]
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 5),
        );
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
