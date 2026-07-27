import { User } from './user.model';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse extends AuthTokens {
  user: User;
}

export interface RefreshResponse extends AuthTokens {}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
