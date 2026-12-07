import { Injectable } from '@nestjs/common';
import { NotifyPagoConfirmadoPayload } from '../../../domain/contracts/acometida-notification.types';
import {
  AcometidaNotificationContent,
  BaseAcometidaNotificationUseCase,
} from './BaseAcometidaNotificationUseCase';

/**
 * Fase 11 (BPMN) — Notificación de pago de inspección confirmado.
 * Se dispara desde: payment-confirmation.confirm (PAGO_PENDIENTE/FACTURA_INSPECCION_EMITIDA -> PAGO_CONFIRMADO).
 * Destinatario: el CLIENTE titular de la solicitud.
 */
@Injectable()
export class NotifyPagoConfirmadoUseCase extends BaseAcometidaNotificationUseCase<NotifyPagoConfirmadoPayload> {
  protected buildContent(
    payload: NotifyPagoConfirmadoPayload,
  ): AcometidaNotificationContent {
    return {
      title: 'Pago de Inspección Confirmado',
      body:
        `Hemos confirmado exitosamente el pago de la tasa de inspección de su solicitud ${payload.solicitudId}. ` +
        'Nuestro equipo técnico procederá a programar la orden de inspección en su predio.',
      channel: 'EMAIL,WHATSAPP,IN_APP',
      priority: 'HIGH',
      fase: 'RECAUDACION',
      accion: 'PAGO_CONFIRMADO',
    };
  }
}
