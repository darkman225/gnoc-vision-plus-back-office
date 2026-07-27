import { AppRole, ServiceDomain, TeamStatus, UserStatus } from './enums';

/**
 * Mirrors backend `User` entity — contract §4. `passwordHash` is never
 * present on API responses; it is listed on the entity for documentation
 * parity only and is not part of the front-end DTO.
 */
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: AppRole;
  status: TeamStatus | null;
  accountStatus: UserStatus;
  services: ServiceDomain[];
  teamId: string | null;
  mustChangePassword: boolean;
  canRunManualExecution: boolean;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  lastLoginAt: string | null;
  mfaEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Payload for `POST /users` — mandatory fields per cahier des charges §4.1.
 * No `accountStatus` field: the backend always creates the account
 * `INACTIVE` (pending activation via the emailed link) — `CreateUserDto`
 * doesn't accept it, and the global `ValidationPipe({ forbidNonWhitelisted:
 * true })` rejects the whole request if it's sent.
 */
export interface CreateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  role: AppRole;
  status: TeamStatus | null;
  services: ServiceDomain[];
  teamId: string;
}

export type UpdateUserRequest = Partial<
  Omit<CreateUserRequest, 'email' | 'teamId'> & {
    canRunManualExecution: boolean;
    teamId: string | null;
  }
>;
