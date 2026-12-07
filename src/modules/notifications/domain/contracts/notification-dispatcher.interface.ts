import { NotificationPriority } from '../schemas/models/NotificationModel';

/**
 * Comando de dominio puro para despachar una notificación.
 * Desacopla la capa de aplicación de detalles de DTOs externos (Clean Architecture / DIP).
 */
export interface NotificationDispatchCommand {
  userId: string;
  title: string;
  body: string;
  channel?: string;
  priority?: NotificationPriority;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Puerto de salida (DIP) para el despacho unificado de notificaciones.
 * Los casos de uso especializados dependen de esta abstracción y no de la clase concreta.
 */
export interface INotificationDispatcher {
  execute(command: NotificationDispatchCommand): Promise<string>;
}

export const NOTIFICATION_DISPATCHER = 'INotificationDispatcher';
