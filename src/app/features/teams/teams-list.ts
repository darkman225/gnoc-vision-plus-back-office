import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Team } from '../../core/models';
import { TeamsService } from '../../core/services/teams.service';
import { HasPermissionDirective } from '../../core/permissions/has-permission.directive';

@Component({
  selector: 'app-teams-list',
  standalone: true,
  imports: [RouterLink, MatTableModule, MatButtonModule, MatIconModule, HasPermissionDirective],
  templateUrl: './teams-list.html',
  styleUrl: './teams-list.scss',
})
export class TeamsList implements OnInit {
  private readonly teamsService = inject(TeamsService);
  private readonly snackBar = inject(MatSnackBar);

  readonly teams = signal<Team[]>([]);
  readonly loading = signal(true);
  readonly displayedColumns = ['name', 'service', 'actions'];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.teamsService.list().subscribe({
      next: (teams) => {
        this.teams.set(teams);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.snackBar.open('Could not load teams.', 'Dismiss', { duration: 4000 });
      },
    });
  }

  delete(team: Team): void {
    if (!confirm(`Delete team "${team.name}"? Members will need to be reassigned.`)) {
      return;
    }
    this.teamsService.delete(team.id).subscribe({
      next: () => {
        this.snackBar.open('Team deleted.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: () => this.snackBar.open('Could not delete team.', 'Dismiss', { duration: 4000 }),
    });
  }
}
