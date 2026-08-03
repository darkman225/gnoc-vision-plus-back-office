/**
 * Declarative sidenav menu, grouped by intent (contract §7: no per-role
 * if/else branching — the Shell iterates this array and filters each entry
 * through `PermissionService.hasPermission`). Items with no `permission`
 * (the dashboard) are visible to every authenticated user regardless of role.
 *
 * Permission keys marked "(contract)" are taken verbatim from
 * GNOC_VISION_PLUS_CONTRACT.md §3. The `role_permissions` table is
 * DB-administered and not exhaustively enumerated by the contract, so
 * the remaining `*.view` / `*.manage` keys below are this app's own
 * consistent extension of that naming convention (documented in README).
 */
export interface MenuItem {
  label: string;
  icon: string;
  route: string;
  permission?: string;
  group: string;
}

export const MENU_ITEMS: MenuItem[] = [
  { label: 'Dashboard', icon: 'dashboard', route: '/dashboard', group: 'Overview' },

  { label: 'Users', icon: 'group', route: '/users', permission: 'user.manage', group: 'Identity' },
  { label: 'Teams', icon: 'diversity_3', route: '/teams', permission: 'team.view', group: 'Identity' },

  { label: 'Roles', icon: 'admin_panel_settings', route: '/roles', permission: 'role.manage', group: 'Governance' },
  {
    label: 'Permissions matrix',
    icon: 'grid_view',
    route: '/permissions',
    permission: 'permission.manage',
    group: 'Governance',
  },
  {
    label: 'Global configuration',
    icon: 'settings',
    route: '/global-config',
    permission: 'config.global.update',
    group: 'Governance',
  },
  {
    label: 'Countries',
    icon: 'public',
    route: '/countries',
    permission: 'country.manage',
    group: 'Governance',
  },

  { label: 'History', icon: 'history', route: '/history', permission: 'history.login.view', group: 'Monitoring' },
  {
    label: 'Audit dashboard',
    icon: 'shield',
    route: '/audit-dashboard',
    permission: 'audit.dashboard.view',
    group: 'Monitoring',
  },

  {
    label: 'API keys',
    icon: 'vpn_key',
    route: '/api-keys',
    permission: 'apikey.manage',
    group: 'Automation',
  },
];
