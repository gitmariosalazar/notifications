import { Injectable } from '@nestjs/common';
import { NotifyContratoGeneradoPayload } from '../../../domain/contracts/acometida-notification.types';
import {
  AcometidaNotificationContent,
  BaseAcometidaNotificationUseCase,
} from './BaseAcometidaNotificationUseCase';

/**
 * Fase 12 (BPMN) — Notificación de contrato de servicio generado y listo para firma.
 * Se dispara desde: contracts.generate (INFORME_APROBADO -> CONTRATO_GENERADO).
 * Destinatario: el CLIENTE titular de la solicitud.
 */
@Injectable()
export class NotifyContratoGeneradoUseCase extends BaseAcometidaNotificationUseCase<NotifyContratoGeneradoPayload> {
  protected buildContent(
    payload: NotifyContratoGeneradoPayload,
  ): AcometidaNotificationContent {
    const numeroContrato = payload.numeroContrato || 'N/A';

    return {
      title: 'Contrato de Servicio Generado — Listo para Firma',
      body:
        `El contrato de servicio N.° ${numeroContrato} para su solicitud ${payload.solicitudId} ha sido generado ` +
        'y se encuentra listo para su revisión y firma en las oficinas o portal de EPAA-AA.',
      channel: 'EMAIL,IN_APP',
      priority: 'HIGH',
      fase: 'CONTRATACION',
      accion: 'CONTRATO_GENERADO',
      extraMetadata: {
        numeroContrato,
      },
    };
  }
}
