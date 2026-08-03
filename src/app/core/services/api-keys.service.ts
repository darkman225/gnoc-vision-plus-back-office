import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiKey, CreateApiKeyRequest, CreatedApiKey } from '../models';

/**
 * Talks to `/api-keys` — machine-to-machine credentials for external scripts
 * (backup/health-check) to report executions via `POST /executions/report`.
 * The raw key only ever appears in `create()`'s response, exactly once.
 */
@Injectable({ providedIn: 'root' })
export class ApiKeysService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api-keys`;

  list(): Observable<ApiKey[]> {
    return this.http.get<ApiKey[]>(this.baseUrl);
  }

  create(request: CreateApiKeyRequest): Observable<CreatedApiKey> {
    return this.http.post<CreatedApiKey>(this.baseUrl, request);
  }

  revoke(id: string): Observable<ApiKey> {
    return this.http.patch<ApiKey>(`${this.baseUrl}/${id}/revoke`, {});
  }
}
