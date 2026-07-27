import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { MatCheckboxModule, MatCheckboxChange } from '@angular/material/checkbox';
import { MatTableModule } from '@angular/material/table';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AppRole, Permission, PermissionScope, RolePermission } from '../../core/models';
import { RolesPermissionsService } from '../../core/services/roles-permissions.service';

interface MatrixRow {
  permission: Permission;
  cells: Record<AppRole, { granted: boolean; scope: PermissionScope }>;
}

@Component({
  selector: 'app-permissions-matrix',
  standalone: true,
  imports: [MatCheckboxModule, MatTableModule, MatButtonToggleModule, MatIconModule, MatTooltipModule],
  templateUrl: './permissions-matrix.html',
  styleUrl: './permissions-matrix.scss',
})
export class PermissionsMatrix implements OnInit {
  private readonly rolesPermissionsService = inject(RolesPermissionsService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly route = inject(ActivatedRoute);

  readonly roles = Object.values(AppRole);
  readonly highlightedRole = signal<AppRole | null>(null);
  readonly rows = signal<MatrixRow[]>([]);
  readonly loading = signal(true);
  readonly modules = computed(() => [...new Set(this.rows().map((row) => row.permission.module))]);

  ngOnInit(): void {
    const roleParam = this.route.snapshot.queryParamMap.get('role');
    if (roleParam && this.roles.includes(roleParam as AppRole)) {
      this.highlightedRole.set(roleParam as AppRole);
    }

    this.loadMatrix();
  }

  rowsForModule(module: string): MatrixRow[] {
    return this.rows().filter((row) => row.permission.module === module);
  }

  private loadMatrix(): void {
    this.loading.set(true);
    this.rolesPermissionsService.listPermissions().subscribe({
      next: (permissions) => {
        this.rolesPermissionsService.listRolePermissions().subscribe({
          next: (rolePermissions) => {
            this.rows.set(this.buildRows(permissions, rolePermissions));
            this.loading.set(false);
          },
          error: () => this.handleLoadError(),
        });
      },
      error: () => this.handleLoadError(),
    });
  }

  private handleLoadError(): void {
    this.loading.set(false);
    this.snackBar.open('Could not load the permissions matrix.', 'Dismiss', { duration: 4000 });
  }

  private buildRows(permissions: Permission[], rolePermissions: RolePermission[]): MatrixRow[] {
    return permissions.map((permission) => {
      const cells = {} as MatrixRow['cells'];
      for (const role of this.roles) {
        const match = rolePermissions.find((rp) => rp.role === role && rp.permissionKey === permission.key);
        cells[role] = { granted: !!match, scope: match?.scope ?? 'ALL' };
      }
      return { permission, cells };
    });
  }

  toggle(row: MatrixRow, role: AppRole, event: MatCheckboxChange): void {
    const granted = event.checked;
    const scope = row.cells[role].scope;

    const call: Observable<unknown> = granted
      ? this.rolesPermissionsService.grantPermission(role, row.permission.key, scope)
      : this.rolesPermissionsService.revokePermission(role, row.permission.key);

    call.subscribe({
      next: () => {
        row.cells[role] = { granted, scope };
        this.snackBar.open(`${role} × ${row.permission.key} updated.`, 'Dismiss', { duration: 2000 });
      },
      error: () => {
        event.source.checked = !granted;
        this.snackBar.open('Could not update this permission.', 'Dismiss', { duration: 4000 });
      },
    });
  }

  toggleScope(row: MatrixRow, role: AppRole): void {
    if (!row.cells[role].granted) {
      return;
    }
    const nextScope: PermissionScope = row.cells[role].scope === 'ALL' ? 'TEAM' : 'ALL';

    this.rolesPermissionsService.grantPermission(role, row.permission.key, nextScope).subscribe({
      next: () => {
        row.cells[role] = { granted: true, scope: nextScope };
      },
      error: () => this.snackBar.open('Could not update the scope.', 'Dismiss', { duration: 4000 }),
    });
  }
}
