import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AppRole, ServiceDomain, Team, TeamStatus } from '../../core/models';
import { UsersService } from '../../core/services/users.service';
import { TeamsService } from '../../core/services/teams.service';

@Component({
  selector: 'app-users-create',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  templateUrl: './users-create.html',
  styleUrl: './users-create.scss',
})
export class UsersCreate implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly usersService = inject(UsersService);
  private readonly teamsService = inject(TeamsService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly roles = Object.values(AppRole);
  readonly services = Object.values(ServiceDomain);
  readonly statuses = Object.values(TeamStatus);
  readonly teams = signal<Team[]>([]);
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    role: [AppRole.FO, [Validators.required]],
    status: [TeamStatus.MEMBER as TeamStatus | null],
    services: [[] as ServiceDomain[], [Validators.required, Validators.minLength(1)]],
    teamId: ['', [Validators.required]],
  });

  ngOnInit(): void {
    this.teamsService.list().subscribe({
      next: (teams) => this.teams.set(teams),
      error: () => this.snackBar.open('Could not load teams.', 'Dismiss', { duration: 4000 }),
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.usersService.create(this.form.getRawValue()).subscribe({
      next: () => {
        this.snackBar.open('User created. An activation link has been sent to their email.', 'Dismiss', {
          duration: 5000,
        });
        this.router.navigate(['/users']);
      },
      error: (error: HttpErrorResponse) => {
        this.submitting.set(false);
        this.errorMessage.set(error.error?.message ?? 'Could not create user.');
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/users']);
  }
}
