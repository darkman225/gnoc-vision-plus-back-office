import { NotificationLevel } from './enums';

/** Mirrors backend `Notification` entity — contract §4. */
export interface Notification {
  id: string;
  userId: string;
  level: NotificationLevel;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}
