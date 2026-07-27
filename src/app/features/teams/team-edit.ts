import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ServiceDomain, TeamStatus, User } from '../../core/models';
import { TeamsService } from '../../core/services/teams.service';
import { UsersService } from '../../core/services/users.service';
import { HasPermissionDirective } from '../../core/permissions/has-permission.directive';

@Component({
  selector: 'app-team-edit',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatInputModule,
    MatTableModule,
    MatIconModule,
    HasPermissionDirective,
  ],
  templateUrl: './team-edit.html',
  styleUrl: './team-edit.scss',
})
export class TeamEdit implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly teamsService = inject(TeamsService);
  private readonly usersService = inject(UsersService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly services = Object.values(ServiceDomain);
  readonly teamStatuses = Object.values(TeamStatus);
  readonly teamId = signal<string | null>(null);
  readonly isNew = computed(() => this.teamId() === null);
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly members = signal<User[]>([]);
  readonly memberColumns = ['name', 'status', 'actions'];

  readonly newMemberForm = this.fb.group({
    userId: ['', [Validators.required]],
    status: [TeamStatus.MEMBER, [Validators.required]],
  });

  readonly allUsers = signal<User[]>([]);
  readonly availableUsers = computed(() => {
    const memberIds = new Set(this.members().map((member) => member.id));
    return this.allUsers().filter((user) => !memberIds.has(user.id));
  });

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    service: [ServiceDomain.RAN, [Validators.required]],
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id && id !== 'new') {
      this.teamId.set(id);
      this.loadTeam(id);
      this.loadMembers(id);
    }
    this.loadAllUsers();
  }

  private loadTeam(id: string): void {
    this.teamsService.get(id).subscribe({
      next: (team) => this.form.patchValue({ name: team.name, service: team.service }),
      error: () => this.snackBar.open('Could not load team.', 'Dismiss', { duration: 4000 }),
    });
  }

  private loadMembers(id: string): void {
    this.usersService.list({ page: 1, pageSize: 200 }).subscribe({
      next: (response) => this.members.set(response.items.filter((user) => user.teamId === id)),
      error: () => undefined,
    });
  }

  private loadAllUsers(): void {
    this.usersService.list({ page: 1, pageSize: 200 }).subscribe({
      next: (response) => this.allUsers.set(response.items),
      error: () => undefined,
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    const request = this.form.getRawValue();

    const call = this.isNew()
      ? this.teamsService.create(request)
      : this.teamsService.update(this.teamId()!, request);

    call.subscribe({
      next: (team) => {
        this.submitting.set(false);
        this.snackBar.open('Team saved.', 'Dismiss', { duration: 3000 });
        if (this.isNew()) {
          this.router.navigate(['/teams', team.id]);
        }
      },
      error: (error: HttpErrorResponse) => {
        this.submitting.set(false);
        this.errorMessage.set(error.error?.message ?? 'Could not save team.');
      },
    });
  }

  addMember(): void {
    if (this.newMemberForm.invalid || !this.teamId()) {
      return;
    }
    const { userId, status } = this.newMemberForm.getRawValue();

    this.usersService.update(userId!, { teamId: this.teamId()!, status: status! }).subscribe({
      next: () => {
        this.snackBar.open('Member assigned.', 'Dismiss', { duration: 3000 });
        this.newMemberForm.reset({ userId: '', status: TeamStatus.MEMBER });
        this.loadMembers(this.teamId()!);
        this.loadAllUsers();
      },
      error: () => this.snackBar.open('Could not assign member.', 'Dismiss', { duration: 4000 }),
    });
  }

  removeMember(user: User): void {
    if (!this.teamId()) return;
    this.usersService.update(user.id, { teamId: null, status: null }).subscribe({
      next: () => {
        this.snackBar.open('Member removed from team.', 'Dismiss', { duration: 3000 });
        this.loadMembers(this.teamId()!);
        this.loadAllUsers();
      },
      error: () => this.snackBar.open('Could not remove member.', 'Dismiss', { duration: 4000 }),
    });
  }
}
