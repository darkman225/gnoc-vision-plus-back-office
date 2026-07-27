import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AppRole,
  CreateUserRequest,
  PaginatedResponse,
  ServiceDomain,
  UpdateUserRequest,
  User,
  UserStatus,
} from '../models';

export interface UsersFilter {
  role?: AppRole;
  service?: ServiceDomain;
  accountStatus?: UserStatus;
  search?: string;
  page?: number;
  pageSize?: number;
}

/** Talks to `GET/POST/PATCH /users` — contract §5. No delete-by-id endpoint is used. */
@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/users`;

  list(filter: UsersFilter): Observable<PaginatedResponse<User>> {
    let params = new HttpParams()
      .set('page', String(filter.page ?? 1))
      .set('pageSize', String(filter.pageSize ?? 20));

    if (filter.role) params = params.set('role', filter.role);
    if (filter.service) params = params.set('service', filter.service);
    if (filter.accountStatus) params = params.set('accountStatus', filter.accountStatus);
    if (filter.search) params = params.set('search', filter.search);

    return this.http.get<PaginatedResponse<User>>(this.baseUrl, { params });
  }

  get(id: string): Observable<User> {
    return this.http.get<User>(`${this.baseUrl}/${id}`);
  }

  create(request: CreateUserRequest): Observable<User> {
    return this.http.post<User>(this.baseUrl, request);
  }

  update(id: string, request: UpdateUserRequest): Observable<User> {
    return this.http.patch<User>(`${this.baseUrl}/${id}`, request);
  }

  /** Soft-delete only — accounts are never hard-deleted (cahier des charges §4.3). */
  deactivate(id: string): Observable<User> {
    return this.http.patch<User>(`${this.baseUrl}/${id}/deactivate`, {});
  }

  reactivate(id: string): Observable<User> {
    return this.http.patch<User>(`${this.baseUrl}/${id}/reactivate`, {});
  }

  /** Public endpoint (no session yet) — consumes the one-time activation link emailed at account creation. */
  activate(token: string, newPassword: string): Observable<User> {
    return this.http.post<User>(`${this.baseUrl}/activate`, { token, newPassword });
  }
}
