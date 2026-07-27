import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { debounceTime } from 'rxjs';
import { AppRole, ServiceDomain, Team, User, UserStatus } from '../../core/models';
import { UsersService } from '../../core/services/users.service';
import { TeamsService } from '../../core/services/teams.service';
import { HasPermissionDirective } from '../../core/permissions/has-permission.directive';
import { ConfirmDialog, ConfirmDialogData } from '../../core/ui/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatTooltipModule,
    HasPermissionDirective,
  ],
  templateUrl: './users-list.html',
  styleUrl: './users-list.scss',
})
export class UsersList implements OnInit {
  private readonly usersService = inject(UsersService);
  private readonly teamsService = inject(TeamsService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  readonly roles = Object.values(AppRole);
  readonly services = Object.values(ServiceDomain);
  readonly statuses = Object.values(UserStatus);
  readonly displayedColumns = ['name', 'role', 'services', 'status', 'team', 'actions'];

  readonly users = signal<User[]>([]);
  readonly total = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(20);
  readonly loading = signal(false);

  readonly teams = signal<Team[]>([]);
  private readonly teamNameById = computed(() => new Map(this.teams().map((team) => [team.id, team.name])));

  readonly filterForm = this.fb.group({
    role: [''],
    service: [''],
    accountStatus: [''],
    search: [''],
  });

  ngOnInit(): void {
    this.load();
    this.teamsService.list().subscribe((teams) => this.teams.set(teams));
    this.filterForm.valueChanges.pipe(debounceTime(300)).subscribe(() => {
      this.pageIndex.set(0);
      this.load();
    });
  }

  teamName(teamId: string | null): string {
    if (!teamId) return '—';
    return this.teamNameById().get(teamId) ?? teamId;
  }

  load(): void {
    this.loading.set(true);
    const { role, service, accountStatus, search } = this.filterForm.getRawValue();

    this.usersService
      .list({
        role: (role || undefined) as AppRole | undefined,
        service: (service || undefined) as ServiceDomain | undefined,
        accountStatus: (accountStatus || undefined) as UserStatus | undefined,
        search: search || undefined,
        page: this.pageIndex() + 1,
        pageSize: this.pageSize(),
      })
      .subscribe({
        next: (response) => {
          this.users.set(response.items);
          this.total.set(response.total);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.snackBar.open('Could not load users.', 'Dismiss', { duration: 4000 });
        },
      });
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  deactivate(user: User): void {
    this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        data: {
          title: 'Deactivate this account?',
          message: `${user.firstName} ${user.lastName} will no longer be able to sign in. Their history is kept and the account can be reactivated at any time.`,
          confirmLabel: 'Deactivate',
          tone: 'danger',
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) return;

        this.usersService.deactivate(user.id).subscribe({
          next: () => {
            this.snackBar.open('User deactivated.', 'Dismiss', { duration: 3000 });
            this.load();
          },
          error: () => this.snackBar.open('Could not deactivate user.', 'Dismiss', { duration: 4000 }),
        });
      });
  }

  reactivate(user: User): void {
    this.usersService.reactivate(user.id).subscribe({
      next: () => {
        this.snackBar.open('User reactivated.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: () => this.snackBar.open('Could not reactivate user.', 'Dismiss', { duration: 4000 }),
    });
  }

  initialsOf(user: User): string {
    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  }

  statusPill(status: UserStatus): 'ok' | 'neutral' | 'critical' {
    if (status === UserStatus.ACTIVE) return 'ok';
    if (status === UserStatus.LOCKED) return 'critical';
    return 'neutral';
  }
}
