/**
 * Mirrors backend `GlobalConfig` entity — contract §4. Stored as one row
 * per key (`GET /config` returns the full list, `PUT /config/:key` updates
 * one entry at a time), editable by ADMIN only, historised in AuditLog on
 * every change.
 */
export interface GlobalConfigEntry<T = unknown> {
  key: string;
  value: T;
  description?: string | null;
  updatedAt: string;
  updatedById?: string | null;
}

export interface UpdateGlobalConfigRequest {
  value: unknown;
  description?: string;
}

export interface AlertThresholds {
  hcFailureRateWarningPercent: number;
  hcFailureRateCriticalPercent: number;
  consecutiveFailuresBeforeAlert: number;
}

export interface PasswordPolicyConfig {
  minLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireDigit: boolean;
  requireSpecialChar: boolean;
  previousPasswordsForbidden: number;
  expiryDays: number;
}

/** Stable keys this app reads/writes in the GlobalConfig key/value store. */
export const GLOBAL_CONFIG_KEYS = {
  alertThresholds: 'alertThresholds',
  hcAutoFrequencyMinutes: 'hcAutoFrequencyMinutes',
  logRetentionDays: 'logRetentionDays',
  passwordPolicy: 'passwordPolicy',
  timezone: 'timezone',
} as const;
