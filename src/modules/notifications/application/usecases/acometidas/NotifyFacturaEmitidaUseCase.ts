import { Injectable } from '@nestjs/common';
import { NotifyFacturaEmitidaPayload } from '../../../domain/contracts/acometida-notification.types';
import {
  AcometidaNotificationContent,
  BaseAcometidaNotificationUseCase,
} from './BaseAcometidaNotificationUseCase';

/**
 * Fase 10 (BPMN) — Notificación de factura de inspección emitida.
 * Se dispara desde: inspection-invoice.create (DOCS_APPROVED -> FACTURA_INSPECCION_EMITIDA).
 * Destinatario: el CLIENTE titular de la solicitud.
 */
@Injectable()
export class NotifyFacturaEmitidaUseCase extends BaseAcometidaNotificationUseCase<NotifyFacturaEmitidaPayload> {
  protected buildContent(
    payload: NotifyFacturaEmitidaPayload,
  ): AcometidaNotificationContent {
    const numeroFactura =
      payload.numerofactura ?? payload.numeroFactura ?? 'N/A';
    const parsedMonto = Number(payload.monto);
    const montoFormateado = Number.isFinite(parsedMonto)
      ? parsedMonto.toFixed(2)
      : String(payload.monto ?? '0.00');

    return {
      title: 'Factura de Inspección Emitida',
      body:
        `Se ha emitido la factura de inspección N.° ${numeroFactura} por un monto de $${montoFormateado} ` +
        `para su solicitud ${payload.solicitudId}. Por favor realice el pago para continuar con el trámite.`,
      channel: 'EMAIL,WHATSAPP,IN_APP',
      priority: 'HIGH',
      fase: 'FACTURACION_INSPECCION',
      accion: 'FACTURA_INSPECCION_EMITIDA',
      extraMetadata: {
        numeroFactura,
        monto: Number.isFinite(parsedMonto) ? parsedMonto : payload.monto,
      },
    };
  }
}
