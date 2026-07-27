import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { forkJoin } from 'rxjs';
import { AuditLog, User, UserStatus } from '../../core/models';
import { AuditService } from '../../core/services/audit.service';
import { UsersService } from '../../core/services/users.service';

interface AttentionEntry {
  user: User;
  reason: 'pending' | 'locked';
}

/**
 * Landing page (replaces the previous "land on /users" default) — an
 * at-a-glance overview of account health and recent security-relevant
 * activity, built from the same `/users` and `/audit-logs` endpoints the
 * Users list and audit-dashboard screens already use. Distinct in scope
 * from `/audit-dashboard` (which is permission-gated and investigation-
 * focused): this page is visible to every authenticated back-office user.
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, RouterLink, MatIconModule, MatButtonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  private readonly usersService = inject(UsersService);
  private readonly auditService = inject(AuditService);

  readonly loading = signal(true);
  readonly loadError = signal(false);

  readonly activeCount = signal(0);
  readonly pendingCount = signal(0);
  readonly lockedCount = signal(0);
  readonly criticalCount24h = signal(0);

  readonly attentionList = signal<AttentionEntry[]>([]);
  readonly recentActivity = signal<AuditLog[]>([]);

  readonly eventLabels: Partial<Record<string, string>> = {
    LOGIN_SUCCESS: 'Successful login',
    LOGIN_FAILED: 'Failed login',
    LOGOUT: 'Logout',
    PASSWORD_CHANGED: 'Password changed',
    ACCOUNT_LOCKED: 'Account locked',
    MANUAL_EXECUTION: 'Manual execution',
    ADMIN_CHANGE: 'Admin change',
  };

  readonly eventSeverity: Partial<Record<string, 'ok' | 'warn' | 'critical' | 'info'>> = {
    LOGIN_SUCCESS: 'ok',
    LOGIN_FAILED: 'critical',
    LOGOUT: 'info',
    PASSWORD_CHANGED: 'warn',
    ACCOUNT_LOCKED: 'critical',
    MANUAL_EXECUTION: 'info',
    ADMIN_CHANGE: 'info',
  };

  readonly hasAttention = computed(() => this.attentionList().length > 0);

  ngOnInit(): void {
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    forkJoin({
      active: this.usersService.list({ accountStatus: UserStatus.ACTIVE, page: 1, pageSize: 1 }),
      pending: this.usersService.list({ accountStatus: UserStatus.INACTIVE, page: 1, pageSize: 5 }),
      locked: this.usersService.list({ accountStatus: UserStatus.LOCKED, page: 1, pageSize: 5 }),
      recent: this.auditService.list({ page: 1, pageSize: 8 }),
      criticalRecent: this.auditService.list({ dateFrom: since24h, page: 1, pageSize: 1 }),
    }).subscribe({
      next: ({ active, pending, locked, recent, criticalRecent }) => {
        this.activeCount.set(active.total);
        this.pendingCount.set(pending.total);
        this.lockedCount.set(locked.total);
        this.criticalCount24h.set(criticalRecent.total);

        this.attentionList.set([
          ...locked.items.map((user) => ({ user, reason: 'locked' as const })),
          ...pending.items.map((user) => ({ user, reason: 'pending' as const })),
        ].slice(0, 6));

        this.recentActivity.set(recent.items);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.loadError.set(true);
      },
    });
  }

  initialsOf(user: User): string {
    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  }
}
