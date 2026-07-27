import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Execution, ExecutionStatus, ExecutionTrigger, ExecutionType, PaginatedResponse, ServiceDomain } from '../models';

/**
 * `ListExecutionsQueryDto` on the backend supports exactly these filters
 * plus pagination — no `triggeredById` and no date-range filter exist
 * there, and the global `ValidationPipe({ forbidNonWhitelisted: true })`
 * rejects the whole request with a 400 if extra query params are sent.
 */
export interface ExecutionsFilter {
  type?: ExecutionType;
  service?: ServiceDomain;
  status?: ExecutionStatus;
  trigger?: ExecutionTrigger;
  equipment?: string;
  page?: number;
  pageSize?: number;
}

/**
 * Talks to `GET /executions` (HC/BK) — contract §5, used for the
 * manual-execution history tab. No CSV export sub-route exists on this
 * resource yet (only `reports` has one).
 */
@Injectable({ providedIn: 'root' })
export class ExecutionsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/executions`;

  list(filter: ExecutionsFilter): Observable<PaginatedResponse<Execution>> {
    let params = new HttpParams()
      .set('page', String(filter.page ?? 1))
      .set('pageSize', String(filter.pageSize ?? 20));

    if (filter.type) params = params.set('type', filter.type);
    if (filter.service) params = params.set('service', filter.service);
    if (filter.status) params = params.set('status', filter.status);
    if (filter.trigger) params = params.set('trigger', filter.trigger);
    if (filter.equipment) params = params.set('equipment', filter.equipment);

    return this.http.get<PaginatedResponse<Execution>>(this.baseUrl, { params });
  }
}
