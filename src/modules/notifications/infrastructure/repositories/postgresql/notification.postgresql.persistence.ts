import { Injectable } from '@nestjs/common';
import { INotificationRepository } from '../../../domain/contracts/notification.interface.repository';
import { NotificationModel, NotificationChannel, NotificationPriority } from '../../../domain/schemas/models/NotificationModel';
import { DatabaseAbstract } from '../../../../../shared/connections/database/abstract/abstract.database';

/**
 * Implementación PostgreSQL del repositorio de notificaciones.
 * Delega la lógica de negocio (resolución de IDs, triggers) a las funciones SQL del schema.
 * OCP: Si se añade un nuevo canal, no se modifica esta clase — solo se hace INSERT en BD.
 */
@Injectable()
export class NotificationPostgreSQLPersistence implements INotificationRepository {
  private readonly UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  constructor(private readonly db: DatabaseAbstract) {}

  private isUuid(id: string): boolean {
    return !!id && this.UUID_REGEX.test(id);
  }

  /**
   * Resuelve cualquier identificador a un UUID válido:
   * 1. Si ya es UUID, lo retorna directamente.
   * 2. Si es una cédula/RUC (id_cliente), busca en public.cliente_usuario.
   * 3. Si es un nombre de usuario (username), busca en public.usuarios.
   */
  async resolveUserId(userId: string): Promise<string> {
    if (!userId) return userId;
    if (this.isUuid(userId)) return userId;

    // 1. Intentar resolver como cliente_id (cédula) en cliente_usuario
    const clientRows = await this.db.query<{ cliente_usuario_id: string }>(
      `SELECT cliente_usuario_id FROM public.cliente_usuario WHERE cliente_id = $1 AND deleted_at IS NULL LIMIT 1`,
      [userId],
    );
    if (clientRows.length > 0) {
      return clientRows[0].cliente_usuario_id;
    }

    // 2. Intentar resolver como username en public.usuarios (empleados/analistas)
    const empRows = await this.db.query<{ usuario_id: string }>(
      `SELECT usuario_id FROM public.usuarios WHERE username = $1 AND activo = TRUE LIMIT 1`,
      [userId],
    );
    if (empRows.length > 0) {
      return empRows[0].usuario_id;
    }

    return userId;
  }

  /**
   * Usa la función `notifications.enviar_notificacion` que:
   * 1. Resuelve IDs de canal y prioridad por código
   * 2. Inserta en user_notification
   * 3. Dispara el trigger pg_notify para WebSocket en tiempo real
   */
  async send(
    userId: string,
    title: string,
    body: string,
    channel: NotificationChannel,
    priority: NotificationPriority,
    entityType: string | null,
    entityId: string | null,
    metadata: Record<string, any>,
  ): Promise<string> {
    const targetUserId = await this.resolveUserId(userId);
    if (!this.isUuid(targetUserId)) {
      throw new Error(
        `No se pudo resolver el ID de usuario "${userId}" a un UUID válido en public.usuarios ni en public.cliente_usuario.`,
      );
    }

    const safeEntityId = entityId && this.isUuid(entityId) ? entityId : null;

    const result = await this.db.query<{ enviar_notificacion: string }>(
      `SELECT notifications.enviar_notificacion($1, $2, $3, $4, $5, $6, $7::uuid, $8) AS enviar_notificacion`,
      [targetUserId, title, body, channel, priority, entityType, safeEntityId, JSON.stringify(metadata)],
    );
    return result[0].enviar_notificacion;
  }

  async findUnreadByUserId(userId: string, limit: number, offset: number): Promise<NotificationModel[]> {
    const targetUserId = await this.resolveUserId(userId);
    if (!this.isUuid(targetUserId)) return [];

    const rows = await this.db.query<any>(
      `SELECT
          n.notification_id, n.id_usuario, n.titulo, n.cuerpo,
          c.codigo AS canal, p.codigo AS prioridad,
          e.codigo AS estado_envio,
          n.entidad_tipo, n.entidad_id, n.metadata,
          n.is_read, n.read_at, n.created_at, n.updated_at
        FROM notifications.user_notification n
        JOIN notifications.canal c ON c.id_canal = n.id_canal
        JOIN notifications.prioridad p ON p.id_prioridad = n.id_prioridad
        JOIN notifications.estado_envio e ON e.id_estado_envio = n.id_estado_envio
        WHERE n.id_usuario = $1 AND n.is_read = FALSE
        ORDER BY n.created_at DESC
        LIMIT $2 OFFSET $3`,
      [targetUserId, limit, offset],
    );
    return rows.map(this.toModel);
  }

  async findAllByUserId(userId: string, limit: number, offset: number): Promise<NotificationModel[]> {
    const targetUserId = await this.resolveUserId(userId);
    if (!this.isUuid(targetUserId)) return [];

    const rows = await this.db.query<any>(
      `SELECT
          n.notification_id, n.id_usuario, n.titulo, n.cuerpo,
          c.codigo AS canal, p.codigo AS prioridad,
          e.codigo AS estado_envio,
          n.entidad_tipo, n.entidad_id, n.metadata,
          n.is_read, n.read_at, n.created_at, n.updated_at
        FROM notifications.user_notification n
        JOIN notifications.canal c ON c.id_canal = n.id_canal
        JOIN notifications.prioridad p ON p.id_prioridad = n.id_prioridad
        JOIN notifications.estado_envio e ON e.id_estado_envio = n.id_estado_envio
        WHERE n.id_usuario = $1
        ORDER BY n.created_at DESC
        LIMIT $2 OFFSET $3`,
      [targetUserId, limit, offset],
    );
    return rows.map(this.toModel);
  }

  async markAsRead(notificationId: string, userId: string): Promise<boolean> {
    const targetUserId = await this.resolveUserId(userId);
    if (!this.isUuid(targetUserId)) return false;

    const result = await this.db.execute(
      `UPDATE notifications.user_notification
        SET is_read = TRUE, read_at = NOW()
        WHERE notification_id = $1 AND id_usuario = $2 AND is_read = FALSE`,
      [notificationId, targetUserId],
    );
    return result.affectedRows > 0;
  }

  async markAllAsRead(userId: string): Promise<number> {
    const targetUserId = await this.resolveUserId(userId);
    if (!this.isUuid(targetUserId)) return 0;

    const result = await this.db.execute(
      `UPDATE notifications.user_notification
        SET is_read = TRUE, read_at = NOW()
        WHERE id_usuario = $1 AND is_read = FALSE`,
      [targetUserId],
    );
    return result.affectedRows;
  }

  async countUnread(userId: string): Promise<number> {
    const targetUserId = await this.resolveUserId(userId);
    if (!this.isUuid(targetUserId)) return 0;

    const rows = await this.db.query<{ total: string }>(
      `SELECT COUNT(*) AS total
        FROM notifications.user_notification
        WHERE id_usuario = $1 AND is_read = FALSE`,
      [targetUserId],
    );
    return Number(rows[0].total);
  }

  async findByEntity(entityType: string, entityId: string): Promise<NotificationModel[]> {
    if (!this.isUuid(entityId)) return [];

    const rows = await this.db.query<any>(
      `SELECT
          n.notification_id, n.id_usuario, n.titulo, n.cuerpo,
          c.codigo AS canal, p.codigo AS prioridad,
          e.codigo AS estado_envio,
          n.entidad_tipo, n.entidad_id, n.metadata,
          n.is_read, n.read_at, n.created_at, n.updated_at
        FROM notifications.user_notification n
        JOIN notifications.canal c ON c.id_canal = n.id_canal
        JOIN notifications.prioridad p ON p.id_prioridad = n.id_prioridad
        JOIN notifications.estado_envio e ON e.id_estado_envio = n.id_estado_envio
        WHERE n.entidad_tipo = $1 AND n.entidad_id = $2::uuid
        ORDER BY n.created_at DESC`,
      [entityType, entityId],
    );
    return rows.map(this.toModel);
  }

  async findUserEmail(userId: string): Promise<string | null> {
    const resolvedId = await this.resolveUserId(userId);

    if (this.isUuid(resolvedId)) {
      // 1. Buscar en empleados (usuarios)
      const empRows = await this.db.query<{ email: string }>(
        `SELECT email FROM public.usuarios WHERE usuario_id = $1 AND activo = TRUE`,
        [resolvedId],
      );
      if (empRows.length > 0) return empRows[0].email;

      // 2. Buscar en cliente_usuario
      const clientRows = await this.db.query<{ email: string }>(
        `SELECT email FROM public.cliente_usuario WHERE cliente_usuario_id = $1 AND deleted_at IS NULL`,
        [resolvedId],
      );
      if (clientRows.length > 0) return clientRows[0].email;
    } else {
      // Fallback: buscar directamente por cédula en cliente_usuario
      const clientRows = await this.db.query<{ email: string }>(
        `SELECT email FROM public.cliente_usuario WHERE cliente_id = $1 AND deleted_at IS NULL LIMIT 1`,
        [userId],
      );
      if (clientRows.length > 0) return clientRows[0].email;
    }

    return null;
  }

  async findUserPhone(userId: string): Promise<string | null> {
    const resolvedId = await this.resolveUserId(userId);

    if (this.isUuid(resolvedId)) {
      const rows = await this.db.query<{ numero: string }>(
        `SELECT t.numero 
         FROM public.cliente_usuario cu
         JOIN public.telefono t ON t.cliente_id = cu.cliente_id
         WHERE cu.cliente_usuario_id = $1 AND cu.is_active = TRUE AND cu.deleted_at IS NULL AND t.es_valido = TRUE
         ORDER BY t.created_at DESC 
         LIMIT 1`,
        [resolvedId],
      );
      if (rows.length > 0) return rows[0].numero;
      
      const rowsFallback = await this.db.query<{ numero: string }>(
        `SELECT t.numero 
         FROM public.cliente_usuario cu
         JOIN public.telefono t ON t.cliente_id = cu.cliente_id
         WHERE cu.cliente_usuario_id = $1 AND cu.is_active = TRUE AND cu.deleted_at IS NULL
         ORDER BY t.created_at DESC 
         LIMIT 1`,
        [resolvedId],
      );
      if (rowsFallback.length > 0) return rowsFallback[0].numero;
    } else {
      const rowsFallback = await this.db.query<{ numero: string }>(
        `SELECT t.numero 
         FROM public.cliente_usuario cu
         JOIN public.telefono t ON t.cliente_id = cu.cliente_id
         WHERE cu.cliente_id = $1 AND cu.is_active = TRUE AND cu.deleted_at IS NULL
         ORDER BY t.created_at DESC 
         LIMIT 1`,
        [userId],
      );
      if (rowsFallback.length > 0) return rowsFallback[0].numero;
    }

    return null;
  }

  async findUserName(userId: string): Promise<string | null> {
    const resolvedId = await this.resolveUserId(userId);

    if (this.isUuid(resolvedId)) {
      // 1. Buscar en empleados (analistas, técnicos, etc.)
      const empRows = await this.db.query<{ nombres: string; apellidos: string }>(
        `SELECT e.nombres, e.apellidos
         FROM public.empleados e
         WHERE e.usuario_id = $1`,
        [resolvedId],
      );
      if (empRows.length > 0) {
        return `${empRows[0].nombres} ${empRows[0].apellidos}`.trim();
      }

      // 2. Cliente del portal
      const clientUserRows = await this.db.query<{ nombres: string; apellidos: string }>(
        `SELECT c.nombres, c.apellidos
         FROM public.cliente_usuario cu
         JOIN public.cliente c ON c.cliente_id = cu.cliente_id
         WHERE cu.cliente_usuario_id = $1`,
        [resolvedId],
      );
      if (clientUserRows.length > 0) {
        return `${clientUserRows[0].nombres} ${clientUserRows[0].apellidos}`.trim();
      }

      const clientRows = await this.db.query<{ username: string }>(
        `SELECT username FROM public.usuarios WHERE usuario_id = $1`,
        [resolvedId],
      );
      return clientRows[0]?.username ?? null;
    } else {
      const clientRows = await this.db.query<{ nombres: string; apellidos: string }>(
        `SELECT nombres, apellidos FROM public.cliente WHERE cliente_id = $1`,
        [userId],
      );
      if (clientRows.length > 0) {
        return `${clientRows[0].nombres} ${clientRows[0].apellidos}`.trim();
      }
      return null;
    }
  }

  async updateDispatchStatus(
    notificationId: string,
    statusCode: 'SENT' | 'FAILED' | 'DELIVERED' | 'PENDING',
    providerResponse?: any,
    errorMessage?: string
  ): Promise<void> {
    // 1. Obtener el id_estado_envio a partir de su código único
    const rows = await this.db.query<{ id_estado_envio: number }>(
      `SELECT id_estado_envio FROM notifications.estado_envio WHERE codigo = $1`,
      [statusCode]
    );
    const idEstado = rows[0]?.id_estado_envio;
    if (!idEstado) return;

    // 2. Actualizar el estado de envío en la notificación del usuario
    await this.db.execute(
      `UPDATE notifications.user_notification 
       SET id_estado_envio = $1 
       WHERE notification_id = $2`,
      [idEstado, notificationId]
    );

    // 3. Registrar en el log histórico detallado de despachos externos
    await this.db.execute(
      `INSERT INTO notifications.user_notification_dispatch_log (
         notification_id, id_estado_envio, provider_response, error_message
       ) VALUES ($1, $2, $3, $4)`,
      [
        notificationId, 
        idEstado, 
        JSON.stringify(providerResponse ?? {}), 
        errorMessage ?? null
      ]
    );
  }

  // ── Adaptador privado: raw SQL row → NotificationModel ────────────────────
  private toModel(row: any): NotificationModel {
    return {
      notificationId: row.notification_id,
      userId: row.id_usuario,
      title: row.titulo,
      body: row.cuerpo,
      channel: row.canal,
      priority: row.prioridad,
      statusCode: row.estado_envio,
      entityType: row.entidad_tipo,
      entityId: row.entidad_id,
      metadata: row.metadata ?? {},
      isRead: row.is_read,
      readAt: row.read_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
