import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { GlobalConfigEntry } from '../models';

/**
 * Talks to `GET /config` (full key/value list) and `PUT /config/:key`
 * (one entry at a time) — ADMIN only, historised in AuditLog (contract §4/§5).
 */
@Injectable({ providedIn: 'root' })
export class GlobalConfigService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/config`;

  list(): Observable<GlobalConfigEntry[]> {
    return this.http.get<GlobalConfigEntry[]>(this.baseUrl);
  }

  set(key: string, value: unknown, description?: string): Observable<GlobalConfigEntry> {
    return this.http.put<GlobalConfigEntry>(`${this.baseUrl}/${key}`, { value, description });
  }
}
