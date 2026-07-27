import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';

@Component({
  selector: 'app-history-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, MatTabsModule],
  templateUrl: './history-shell.html',
  styleUrl: './history-shell.scss',
})
export class HistoryShell {
  readonly tabs = [
    { label: 'Login history', route: 'login' },
    { label: 'Manual executions', route: 'executions' },
    { label: 'Notifications', route: 'notifications' },
    { label: 'Admin changes', route: 'admin-changes' },
  ];
}
