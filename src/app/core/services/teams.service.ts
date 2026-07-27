import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CreateTeamRequest, Team, UpdateTeamRequest } from '../models';

/**
 * Talks to `/teams` — contract §5 & §8 (teams module). `GET /teams` returns
 * a plain array (the backend doesn't paginate this endpoint — it's a small,
 * bounded reference list, one row per team). There is no dedicated
 * `/teams/:id/members` endpoint; member composition comes nested in
 * `GET /teams/:id`, and membership itself is managed through
 * `UsersService.update()` (teamId/status live on the User record).
 */
@Injectable({ providedIn: 'root' })
export class TeamsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/teams`;

  list(): Observable<Team[]> {
    return this.http.get<Team[]>(this.baseUrl);
  }

  get(id: string): Observable<Team> {
    return this.http.get<Team>(`${this.baseUrl}/${id}`);
  }

  create(request: CreateTeamRequest): Observable<Team> {
    return this.http.post<Team>(this.baseUrl, request);
  }

  update(id: string, request: UpdateTeamRequest): Observable<Team> {
    return this.http.patch<Team>(`${this.baseUrl}/${id}`, request);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
