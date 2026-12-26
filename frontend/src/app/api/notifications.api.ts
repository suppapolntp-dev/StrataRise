import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app-config.token';

export interface NotificationItemDto {
  id: string;
  title: string;
  message: string;
  category: string;
  linkRoute: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationListDto {
  unreadCount: number;
  items: NotificationItemDto[];
}

@Injectable({ providedIn: 'root' })
export class NotificationsApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  list(): Observable<NotificationListDto> {
    return this.http.get<NotificationListDto>(`${this.config.apiBaseUrl}/core/notifications`);
  }

  markRead(id: string): Observable<void> {
    return this.http.post<void>(`${this.config.apiBaseUrl}/core/notifications/${id}/read`, {});
  }

  markAllRead(): Observable<void> {
    return this.http.post<void>(`${this.config.apiBaseUrl}/core/notifications/read-all`, {});
  }
}
