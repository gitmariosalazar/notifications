import { Injectable } from '@nestjs/common';
import { NotifyDocsAprobadosPayload } from '../../../domain/contracts/acometida-notification.types';
import {
  AcometidaNotificationContent,
  BaseAcometidaNotificationUseCase,
} from './BaseAcometidaNotificationUseCase';

/**
 * Fase 3 (BPMN) — Notificación de documentos aprobados.
 * Se dispara desde: document-validation.validate_documents (DOCS_SUBMITTED -> DOCS_APPROVED).
 * Destinatario: el CLIENTE titular de la solicitud.
 */
@Injectable()
export class NotifyDocsAprobadosUseCase extends BaseAcometidaNotificationUseCase<NotifyDocsAprobadosPayload> {
  protected buildContent(
    payload: NotifyDocsAprobadosPayload,
  ): AcometidaNotificationContent {
    return {
      title: 'Documentos Aprobados — Solicitud de Acometida',
      body:
        `Los documentos de su solicitud ${payload.solicitudId} han sido revisados y aprobados conforme. ` +
        'Su trámite continuará con la emisión de la orden de cobro de inspección.',
      channel: 'EMAIL,IN_APP',
      priority: 'HIGH',
      fase: 'VALIDACION_DOCUMENTAL',
      accion: 'DOCS_APPROVED',
    };
  }
}
