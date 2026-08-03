import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatDividerModule } from '@angular/material/divider';
import { catchError, of } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ServiceDomain } from '../models';
import { AuthService } from '../auth/auth.service';
import { InactivityService } from '../auth/inactivity.service';
import { PermissionService } from '../permissions/permission.service';
import { MenuItem, MENU_ITEMS } from './menu-config';
import { NotificationBellService } from './notification-bell.service';

interface MenuGroup {
  name: string;
  items: MenuItem[];
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatBadgeModule,
    MatDividerModule,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly permissionService = inject(PermissionService);
  private readonly inactivityService = inject(InactivityService);
  private readonly notificationBell = inject(NotificationBellService);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly envLabel = environment.envLabel;
  readonly currentUser = this.authService.currentUser;
  readonly unreadCount = this.notificationBell.unreadCount;
  readonly notifications = this.notificationBell.notifications;
  readonly sidenavOpen = signal(true);
  readonly serviceDomainCount = Object.values(ServiceDomain).length;

  /** `null` while the initial check is in flight — never shown as a claim either way until we know. */
  readonly backendOnline = signal<boolean | null>(null);

  private readonly visibleItems = computed(() =>
    MENU_ITEMS.filter((item) => !item.permission || this.permissionService.hasPermission(item.permission)),
  );

  readonly menuGroups = computed<MenuGroup[]>(() => {
    const groups: MenuGroup[] = [];
    for (const item of this.visibleItems()) {
      let group = groups.find((g) => g.name === item.group);
      if (!group) {
        group = { name: item.group, items: [] };
        groups.push(group);
      }
      group.items.push(item);
    }
    return groups;
  });

  readonly initials = computed(() => {
    const user = this.currentUser();
    if (!user) return '?';
    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  });

  ngOnInit(): void {
    this.inactivityService.start();
    this.notificationBell.refresh().subscribe({ error: () => undefined });

    this.http
      .get(`${environment.apiBaseUrl}/health`)
      .pipe(catchError(() => of(null)))
      .subscribe((result) => this.backendOnline.set(result !== null));
  }

  toggleSidenav(): void {
    this.sidenavOpen.update((open) => !open);
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => this.router.navigate(['/login']),
      error: () => this.router.navigate(['/login']),
    });
  }

  markNotificationRead(id: string): void {
    this.notificationBell.markAsRead(id).subscribe({ error: () => undefined });
  }
}
