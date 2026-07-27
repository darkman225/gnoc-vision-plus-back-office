import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AppRole, RolePermission } from '../../core/models';
import { RolesPermissionsService } from '../../core/services/roles-permissions.service';
import { HasPermissionDirective } from '../../core/permissions/has-permission.directive';

interface RoleSummary {
  role: AppRole;
  description: string;
  permissionCount: number;
}

const ROLE_DESCRIPTIONS: Record<AppRole, string> = {
  [AppRole.ADMIN]: 'System administrator — full access to back-office and front-end (global scope).',
  [AppRole.SUPPORT]: 'Technical support — extended read access and targeted actions (global or assigned scope).',
  [AppRole.FO]: 'Front Office — executes field operations (HC/BK) within their service/team.',
  [AppRole.BO]: 'Back Office — processing, control and reporting within their service/team.',
};

@Component({
  selector: 'app-roles-list',
  standalone: true,
  imports: [RouterLink, MatCardModule, MatButtonModule, MatIconModule, HasPermissionDirective],
  templateUrl: './roles-list.html',
  styleUrl: './roles-list.scss',
})
export class RolesList implements OnInit {
  private readonly rolesPermissionsService = inject(RolesPermissionsService);
  private readonly snackBar = inject(MatSnackBar);

  readonly roleSummaries = signal<RoleSummary[]>(
    Object.values(AppRole).map((role) => ({
      role,
      description: ROLE_DESCRIPTIONS[role],
      permissionCount: 0,
    })),
  );

  ngOnInit(): void {
    this.rolesPermissionsService.listRolePermissions().subscribe({
      next: (rolePermissions: RolePermission[]) => {
        this.roleSummaries.update((summaries) =>
          summaries.map((summary) => ({
            ...summary,
            permissionCount: rolePermissions.filter((rp) => rp.role === summary.role).length,
          })),
        );
      },
      error: () => this.snackBar.open('Could not load role permission counts.', 'Dismiss', { duration: 4000 }),
    });
  }
}
