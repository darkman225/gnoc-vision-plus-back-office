import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AppRole, ServiceDomain, Team, TeamStatus } from '../../core/models';
import { UsersService } from '../../core/services/users.service';
import { TeamsService } from '../../core/services/teams.service';

@Component({
  selector: 'app-users-edit',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
  ],
  templateUrl: './users-edit.html',
  styleUrl: './users-edit.scss',
})
export class UsersEdit implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly usersService = inject(UsersService);
  private readonly teamsService = inject(TeamsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  private readonly userId = this.route.snapshot.paramMap.get('id')!;

  readonly roles = Object.values(AppRole);
  readonly services = Object.values(ServiceDomain);
  readonly statuses = Object.values(TeamStatus);
  readonly teams = signal<Team[]>([]);
  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly userLabel = signal('');

  readonly form = this.fb.nonNullable.group({
    role: [AppRole.FO, [Validators.required]],
    status: [null as TeamStatus | null],
    services: [[] as ServiceDomain[], [Validators.required, Validators.minLength(1)]],
    teamId: [null as string | null],
    canRunManualExecution: [false],
  });

  ngOnInit(): void {
    this.teamsService.list().subscribe({
      next: (teams) => this.teams.set(teams),
      error: () => this.snackBar.open('Could not load teams.', 'Dismiss', { duration: 4000 }),
    });

    this.usersService.get(this.userId).subscribe({
      next: (user) => {
        this.userLabel.set(`${user.firstName} ${user.lastName}`);
        this.form.patchValue({
          role: user.role,
          status: user.status,
          services: user.services,
          teamId: user.teamId,
          canRunManualExecution: user.canRunManualExecution,
        });
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.snackBar.open('Could not load this user.', 'Dismiss', { duration: 4000 });
      },
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.usersService.update(this.userId, this.form.getRawValue()).subscribe({
      next: () => {
        this.snackBar.open('User updated.', 'Dismiss', { duration: 3000 });
        this.router.navigate(['/users']);
      },
      error: (error: HttpErrorResponse) => {
        this.submitting.set(false);
        this.errorMessage.set(error.error?.message ?? 'Could not update this user.');
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/users']);
  }
}
