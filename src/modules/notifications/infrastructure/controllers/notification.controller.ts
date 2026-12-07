import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { SendNotificationUseCase } from '../../application/usecases/SendNotificationUseCase';
import { GetUnreadNotificationsUseCase } from '../../application/usecases/GetUnreadNotificationsUseCase';
import { GetAllNotificationsUseCase } from '../../application/usecases/GetAllNotificationsUseCase';
import { MarkAsReadUseCase } from '../../application/usecases/MarkAsReadUseCase';
import { MarkAllAsReadUseCase } from '../../application/usecases/MarkAllAsReadUseCase';
import { GetUnreadCountUseCase } from '../../application/usecases/GetUnreadCountUseCase';
import { SendNotificationDto } from '../../application/dto/request/send-notification.dto';

/**
 * NotificationController — Adaptador de entrada Kafka para operaciones genéricas de notificaciones.
 * Escucha los MessagePatterns genéricos del topic notifications_topic.
 * SRP: Solo traduce mensajes Kafka de gestión de notificaciones a llamadas de UseCase.
 * (Los eventos especializados del proceso BPMN de Acometidas viven en AcometidasNotificationController.)
 */
@Controller()
export class NotificationController {
  private readonly logger = new Logger(NotificationController.name);

  constructor(
    private readonly sendNotificationUseCase: SendNotificationUseCase,
    private readonly getUnreadUseCase: GetUnreadNotificationsUseCase,
    private readonly getAllUseCase: GetAllNotificationsUseCase,
    private readonly markAsReadUseCase: MarkAsReadUseCase,
    private readonly markAllAsReadUseCase: MarkAllAsReadUseCase,
    private readonly getUnreadCountUseCase: GetUnreadCountUseCase,
  ) {}

  @MessagePattern('notifications.send')
  async send(@Payload() dto: SendNotificationDto) {
    this.logger.log(`[notifications.send] user: ${dto.userId}`);
    return await this.sendNotificationUseCase.execute(dto);
  }

  @MessagePattern('notifications.get_unread')
  async getUnread(
    @Payload() payload: { userId: string; limit?: number; offset?: number },
  ) {
    this.logger.log(`[notifications.get_unread] user: ${payload.userId}`);
    return await this.getUnreadUseCase.execute(
      payload.userId,
      payload.limit,
      payload.offset,
    );
  }

  @MessagePattern('notifications.get_all')
  async getAll(
    @Payload() payload: { userId: string; limit?: number; offset?: number },
  ) {
    this.logger.log(`[notifications.get_all] user: ${payload.userId}`);
    return await this.getAllUseCase.execute(
      payload.userId,
      payload.limit,
      payload.offset,
    );
  }

  @MessagePattern('notifications.get_unread_count')
  async getUnreadCount(@Payload() userId: string) {
    this.logger.log(`[notifications.get_unread_count] user: ${userId}`);
    return await this.getUnreadCountUseCase.execute(userId);
  }

  @MessagePattern('notifications.mark_as_read')
  async markAsRead(
    @Payload() payload: { notificationId: string; userId: string },
  ) {
    this.logger.log(
      `[notifications.mark_as_read] notif: ${payload.notificationId}`,
    );
    return await this.markAsReadUseCase.execute(
      payload.notificationId,
      payload.userId,
    );
  }

  @MessagePattern('notifications.mark_all_as_read')
  async markAllAsRead(@Payload() userId: string) {
    this.logger.log(`[notifications.mark_all_as_read] user: ${userId}`);
    return await this.markAllAsReadUseCase.execute(userId);
  }
}
