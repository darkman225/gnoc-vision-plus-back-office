import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuditLog, AuditLogFilter, PaginatedResponse } from '../models';

/**
 * Talks to `GET /audit-logs` — read-only, append-only per contract §4/§5.
 * This app never issues update/delete calls against this resource. Note:
 * the backend's `AuditLogQueryDto` uses `from`/`to` for the date range
 * (not `dateFrom`/`dateTo`) and has no export sub-route — CSV export isn't
 * available for audit logs yet (only `reports` has one).
 */
@Injectable({ providedIn: 'root' })
export class AuditService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/audit-logs`;

  private buildParams(filter: AuditLogFilter): HttpParams {
    let params = new HttpParams()
      .set('page', String(filter.page ?? 1))
      .set('pageSize', String(filter.pageSize ?? 20));

    if (filter.userId) params = params.set('userId', filter.userId);
    if (filter.eventType) params = params.set('eventType', filter.eventType);
    if (filter.service) params = params.set('service', filter.service);
    if (filter.dateFrom) params = params.set('from', filter.dateFrom);
    if (filter.dateTo) params = params.set('to', filter.dateTo);

    return params;
  }

  list(filter: AuditLogFilter): Observable<PaginatedResponse<AuditLog>> {
    return this.http.get<PaginatedResponse<AuditLog>>(this.baseUrl, {
      params: this.buildParams(filter),
    });
  }
}
