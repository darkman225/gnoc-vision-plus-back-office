import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Notification, PaginatedResponse } from '../models';

export interface NotificationsFilter {
  read?: boolean;
  page?: number;
  pageSize?: number;
}

/**
 * `GET /notifications` (`NotificationsController#findMine`) is hard-scoped
 * server-side to the calling user's own notifications and its
 * `ListNotificationsQueryDto` only accepts `read` — there is no `userId`,
 * `level` or date-range filter, and no admin-wide "every user's
 * notifications" endpoint exists yet. This service — and the "notification
 * history" tab it backs — therefore only shows the signed-in admin's own
 * notifications for now; a cross-user view would need a new backend route.
 */
@Injectable({ providedIn: 'root' })
export class NotificationsAdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/notifications`;

  list(filter: NotificationsFilter): Observable<PaginatedResponse<Notification>> {
    let params = new HttpParams()
      .set('page', String(filter.page ?? 1))
      .set('pageSize', String(filter.pageSize ?? 20));

    if (filter.read !== undefined) params = params.set('read', String(filter.read));

    return this.http.get<PaginatedResponse<Notification>>(this.baseUrl, { params });
  }
}
