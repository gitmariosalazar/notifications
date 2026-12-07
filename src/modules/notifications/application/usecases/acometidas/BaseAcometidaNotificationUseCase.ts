import { Inject } from '@nestjs/common';
import {
  INotificationDispatcher,
  NOTIFICATION_DISPATCHER,
} from '../../../domain/contracts/notification-dispatcher.interface';
import {
  ACOMETIDA_NOTIFICATION_ENTITY_TYPE,
  ACOMETIDA_NOTIFICATION_MODULE,
  BaseAcometidaNotificationPayload,
  IAcometidaNotificationUseCase,
} from '../../../domain/contracts/acometida-notification.types';
import { NotificationPriority } from '../../../domain/schemas/models/NotificationModel';

export interface AcometidaNotificationContent {
  title: string;
  body: string;
  channel: string;
  priority: NotificationPriority;
  fase: string;
  accion: string;
  extraMetadata?: Record<string, unknown>;
}

/**
 * BaseAcometidaNotificationUseCase — Template Method para notificaciones BPMN de Acometidas.
 *
 * Principios aplicados:
 *  - SRP: Centraliza la construcción de metadatos estándar y delegación al dispatcher.
 *  - OCP: Extensible para nuevas fases del flujo sin duplicar lógica ni modificar clases existentes.
 *  - LSP: Cualquier subclase cumple estrictamente IAcometidaNotificationUseCase<TPayload>.
 *  - DIP: Depende exclusivamente del puerto de dominio INotificationDispatcher.
 */
export abstract class BaseAcometidaNotificationUseCase<
  TPayload extends BaseAcometidaNotificationPayload,
> implements IAcometidaNotificationUseCase<TPayload>
{
  constructor(
    @Inject(NOTIFICATION_DISPATCHER)
    private readonly notificationDispatcher: INotificationDispatcher,
  ) {}

  protected abstract buildContent(
    payload: TPayload,
  ): AcometidaNotificationContent;

  async execute(payload: TPayload): Promise<string> {
    const content = this.buildContent(payload);

    return await this.notificationDispatcher.execute({
      userId: payload.userId,
      title: content.title,
      body: content.body,
      channel: content.channel,
      priority: content.priority,
      entityType: ACOMETIDA_NOTIFICATION_ENTITY_TYPE,
      entityId: payload.solicitudId,
      metadata: {
        solicitudId: payload.solicitudId,
        modulo: ACOMETIDA_NOTIFICATION_MODULE,
        fase: content.fase,
        accion: content.accion,
        ...content.extraMetadata,
        ...payload.metadata,
      },
    });
  }
}
