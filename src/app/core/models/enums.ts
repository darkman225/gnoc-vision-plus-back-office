/**
 * Shared enums — MUST mirror GNOC_VISION_PLUS_CONTRACT.md §2 exactly
 * (same names / same string values as backend and business front-end).
 */

export enum AppRole {
  ADMIN = 'ADMIN',
  SUPPORT = 'SUPPORT',
  FO = 'FO',
  BO = 'BO',
}

export enum TeamStatus {
  MANAGER = 'MANAGER',
  TL = 'TL',
  MEMBER = 'MEMBER',
}

export enum ServiceDomain {
  RAN = 'RAN',
  TX = 'TX',
  CORE = 'CORE',
  IN = 'IN',
  VAS = 'VAS',
  PM = 'PM',
  IP = 'IP',
  IM = 'IM',
}

export enum ExecutionType {
  HC = 'HC',
  BK = 'BK',
}

export enum ExecutionStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
}

export enum ExecutionTrigger {
  MANUAL = 'MANUAL',
  SCHEDULED = 'SCHEDULED',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  LOCKED = 'LOCKED',
}

export enum NotificationLevel {
  INFO = 'INFO',
  ALERT = 'ALERT',
  CRITICAL = 'CRITICAL',
}

export enum AuditEventType {
  LOGIN_SUCCESS = 'LOGIN_SUCCESS',
  LOGIN_FAILED = 'LOGIN_FAILED',
  LOGOUT = 'LOGOUT',
  PASSWORD_CHANGED = 'PASSWORD_CHANGED',
  ACCOUNT_LOCKED = 'ACCOUNT_LOCKED',
  MANUAL_EXECUTION = 'MANUAL_EXECUTION',
  ADMIN_CHANGE = 'ADMIN_CHANGE',
}

/** Scope column carried on `role_permissions` (contract §3). */
export type PermissionScope = 'ALL' | 'TEAM';

/** Generic success/failure result recorded on audit rows (contract §4). */
export type AuditResult = 'SUCCESS' | 'FAILED';
