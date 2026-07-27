import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Notification, PaginatedResponse } from '../models';

/**
 * Powers the header notifications bell: fetches the current user's
 * notifications (`GET /notifications`, contract §5) and tracks the
 * unread count.
 */
@Injectable({ providedIn: 'root' })
export class NotificationBellService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/notifications`;

  private readonly notificationsSignal = signal<Notification[]>([]);
  readonly notifications = this.notificationsSignal.asReadonly();
  readonly unreadCount = computed(
    () => this.notificationsSignal().filter((notification) => !notification.read).length,
  );

  refresh() {
    return this.http.get<PaginatedResponse<Notification>>(this.baseUrl, {
      params: { page: '1', pageSize: '10' },
    }).pipe(tap((response) => this.notificationsSignal.set(response.items)));
  }

  markAsRead(id: string) {
    return this.http.patch<Notification>(`${this.baseUrl}/${id}/read`, {}).pipe(
      tap((updated) => {
        this.notificationsSignal.update((list) =>
          list.map((notification) => (notification.id === id ? updated : notification)),
        );
      }),
    );
  }
}
